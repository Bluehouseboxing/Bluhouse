import asyncio
import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import BOGOTA, today_bogota
from app.models.finance import Expense, MonthlyClosing, Payment
from app.models.enums import MembershipStatus, PaymentSource, PaymentStatus, RiskLevel, UserRole
from app.models.membership import Membership, MembershipPlan
from app.models.pos import Sale
from app.models.user import PartnerProfile, StudentProfile, User
from app.schemas.finance import ExpenseCreate, PaymentApproveRequest, PaymentCreate, PaymentRejectRequest
from app.services.audit import write_audit_log
from app.services.image_validation import normalize_proof_image, validate_proof_image
from app.services.payroll import calculate_payroll_for_coach
from app.services.storage import StorageNotConfiguredError, read_proof_image, upload_proof_image

# --------------------------------------------------------------------------
# Payments
# --------------------------------------------------------------------------


MAX_PAYMENT_CENTS = 5_000_000_000  # 50 millones de pesos: un valor mayor es casi seguro un error de digitacion


async def _find_by_idempotency_key(db: AsyncSession, *, tenant_id: uuid.UUID, key: str) -> Payment | None:
    return (
        await db.execute(select(Payment).where(Payment.tenant_id == tenant_id, Payment.idempotency_key == key))
    ).scalar_one_or_none()


async def create_payment(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: PaymentCreate,
    file_bytes: bytes,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
    idempotency_key: str | None = None,
) -> Payment:
    if body.amount_cents > MAX_PAYMENT_CENTS:
        raise HTTPException(status_code=422, detail="Amount is above the allowed maximum")

    # Reintento del mismo envio (doble clic, red lenta): devuelve el pago ya creado en vez de duplicarlo.
    # Solo vale para el mismo usuario; una clave ajena nunca revela ni reutiliza el pago de otro.
    if idempotency_key:
        existing = await _find_by_idempotency_key(db, tenant_id=tenant_id, key=idempotency_key)
        if existing is not None:
            if existing.created_by_user_id != actor_user_id:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Idempotency key already used")
            return existing

    # El pagador y el plan DEBEN ser de este club: antes se confiaba en los UUID del formulario, asi que un
    # pago podia apuntar a un alumno o plan de otro club (y al aprobarse, regalarle una membresia).
    if body.payer_user_id is not None:
        payer = (
            await db.execute(
                select(User.id).where(
                    User.id == body.payer_user_id,
                    User.tenant_id == tenant_id,
                    User.role == UserRole.STUDENT,
                    User.is_active.is_(True),
                )
            )
        ).scalar_one_or_none()
        if payer is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payer not found")
    if body.membership_plan_id is not None:
        plan_ok = (
            await db.execute(
                select(MembershipPlan.id).where(
                    MembershipPlan.id == body.membership_plan_id,
                    MembershipPlan.tenant_id == tenant_id,
                    MembershipPlan.is_active.is_(True),
                )
            )
        ).scalar_one_or_none()
        if plan_ok is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membership plan not found")

    # Firma/tamano primero (barato), luego decodificar y re-codificar: elimina EXIF y cargas embebidas,
    # rechaza archivos que parecen imagen pero no lo son y da la huella de los pixeles.
    try:
        validate_proof_image(file_bytes)
        clean_bytes, content_type, digest = normalize_proof_image(file_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    duplicate = (
        await db.execute(
            select(Payment.id).where(
                Payment.tenant_id == tenant_id,
                Payment.proof_sha256 == digest,
                Payment.status != PaymentStatus.REJECTED,
            )
        )
    ).scalar_one_or_none()
    if duplicate is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This proof was already used for another payment")

    try:
        # boto3 es sincrono: fuera del event loop para no congelar al resto de usuarios durante la subida.
        file_key = await asyncio.to_thread(upload_proof_image, clean_bytes, content_type)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Proof storage is not configured") from exc

    payment = Payment(
        tenant_id=tenant_id,
        source=body.source,
        method=body.method,
        status=PaymentStatus.PENDING_REVIEW,
        amount_cents=body.amount_cents,
        payer_user_id=body.payer_user_id,
        membership_plan_id=body.membership_plan_id,
        proof_file_key=file_key,
        proof_sha256=digest,
        idempotency_key=idempotency_key,
        created_by_user_id=actor_user_id,
        notes=body.notes,
    )
    db.add(payment)
    try:
        await db.flush()
    except IntegrityError as exc:
        # Carrera: dos envios simultaneos pasaron las comprobaciones; los indices unicos deciden.
        await db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Duplicate payment or proof") from exc

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="PAYMENT_CREATED",
        entity_type="Payment",
        entity_id=payment.id,
        after_state={"status": payment.status.value, "amount_cents": payment.amount_cents},
    )
    await db.commit()
    return payment


async def get_payment_proof(db: AsyncSession, *, tenant_id: uuid.UUID, payment_id: uuid.UUID) -> tuple[bytes, str]:
    """Comprobante de un pago del club (el admin lo ve ANTES de aprobar)."""
    payment = (
        await db.execute(select(Payment).where(Payment.id == payment_id, Payment.tenant_id == tenant_id))
    ).scalar_one_or_none()
    if payment is None or not payment.proof_file_key:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Proof not found")
    try:
        return await asyncio.to_thread(read_proof_image, payment.proof_file_key)
    except (StorageNotConfiguredError, FileNotFoundError) as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Proof is not available") from exc


async def list_payments(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    status_filter: PaymentStatus | None = None,
) -> list[Payment]:
    query = select(Payment).where(Payment.tenant_id == tenant_id)
    if status_filter is not None:
        query = query.where(Payment.status == status_filter)
    query = query.order_by(Payment.created_at.desc())
    return list((await db.execute(query)).scalars().all())


async def _get_payment_for_update(
    db: AsyncSession, *, tenant_id: uuid.UUID, payment_id: uuid.UUID
) -> Payment:
    payment = (
        await db.execute(
            select(Payment)
            .where(Payment.id == payment_id, Payment.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if payment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment not found")
    return payment


async def approve_payment(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    payment_id: uuid.UUID,
    body: PaymentApproveRequest,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Payment:
    payment = await _get_payment_for_update(db, tenant_id=tenant_id, payment_id=payment_id)

    if payment.status != PaymentStatus.PENDING_REVIEW:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only a pending payment can be approved",
        )

    before_status = payment.status
    payment.status = PaymentStatus.APPROVED
    payment.approved_by_user_id = actor_user_id
    payment.approved_at = datetime.now(timezone.utc)
    if body.notes:
        payment.notes = body.notes

    membership: Membership | None = None
    if payment.source == PaymentSource.MEMBERSHIP:
        membership = await _extend_or_create_membership(
            db,
            tenant_id=tenant_id,
            student_user_id=payment.payer_user_id,
            plan_id=payment.membership_plan_id,
            payment_id=payment.id,
        )

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="PAYMENT_APPROVED",
        entity_type="Payment",
        entity_id=payment.id,
        before_state={"status": before_status.value},
        after_state={
            "status": payment.status.value,
            **({"membership_id": str(membership.id), "expires_on": str(membership.expires_on)} if membership else {}),
        },
    )
    await db.commit()
    return payment


async def _extend_or_create_membership(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    student_user_id: uuid.UUID | None,
    plan_id: uuid.UUID | None,
    payment_id: uuid.UUID,
) -> Membership:
    """Approving a MEMBERSHIP payment is what actually grants the student
    their classes/days -- without this the "approve" button was a no-op
    beyond bookkeeping. A tiquetera plan tops up classes_remaining
    additively (it's credits, not a replacement); an unlimited plan
    (classes_included=None) only moves the expiry date, since bookings
    never check classes_remaining for it."""

    if student_user_id is None or plan_id is None:
        # Schema validation on PaymentCreate already requires both when
        # source=MEMBERSHIP, so this only guards against a row created
        # before that constraint existed.
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment is missing payer_user_id or membership_plan_id",
        )

    plan = (
        await db.execute(
            select(MembershipPlan).where(
                MembershipPlan.id == plan_id, MembershipPlan.tenant_id == tenant_id
            )
        )
    ).scalar_one_or_none()
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Membership plan not found")

    student = (
        await db.execute(
            select(StudentProfile)
            .where(StudentProfile.user_id == student_user_id, StudentProfile.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found")

    today = today_bogota()
    existing = (
        await db.execute(
            select(Membership)
            .where(
                Membership.student_id == student_user_id,
                Membership.tenant_id == tenant_id,
                Membership.status == MembershipStatus.ACTIVE,
                Membership.expires_on >= today,
            )
            .order_by(Membership.expires_on.desc())
            .with_for_update()
            .limit(1)
        )
    ).scalar_one_or_none()

    if existing is not None:
        existing.expires_on = existing.expires_on + timedelta(days=plan.duration_days)
        membership = existing
    else:
        membership = Membership(
            tenant_id=tenant_id,
            student_id=student_user_id,
            plan_id=plan.id,
            starts_on=today,
            expires_on=today + timedelta(days=plan.duration_days),
            status=MembershipStatus.ACTIVE,
            payment_id=payment_id,
        )
        db.add(membership)

    if plan.classes_included is not None:
        student.classes_remaining += plan.classes_included
    student.risk_level = RiskLevel.GREEN

    await db.flush()
    return membership


async def reject_payment(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    payment_id: uuid.UUID,
    body: PaymentRejectRequest,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Payment:
    payment = await _get_payment_for_update(db, tenant_id=tenant_id, payment_id=payment_id)

    if payment.status != PaymentStatus.PENDING_REVIEW:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only a pending payment can be rejected",
        )

    before_status = payment.status
    payment.status = PaymentStatus.REJECTED
    payment.approved_by_user_id = actor_user_id
    payment.approved_at = datetime.now(timezone.utc)
    if body.notes:
        payment.notes = body.notes

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="PAYMENT_REJECTED",
        entity_type="Payment",
        entity_id=payment.id,
        before_state={"status": before_status.value},
        after_state={"status": payment.status.value},
    )
    await db.commit()
    return payment


# --------------------------------------------------------------------------
# Expenses
# --------------------------------------------------------------------------


async def create_expense(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: ExpenseCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Expense:
    expense = Expense(
        tenant_id=tenant_id,
        description=body.description,
        amount_cents=body.amount_cents,
        incurred_on=body.incurred_on,
        created_by_user_id=actor_user_id,
    )
    db.add(expense)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="EXPENSE_CREATED",
        entity_type="Expense",
        entity_id=expense.id,
        after_state={"amount_cents": expense.amount_cents, "incurred_on": str(expense.incurred_on)},
    )
    await db.commit()
    return expense


async def list_expenses(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[Expense]:
    query = select(Expense).where(Expense.tenant_id == tenant_id)
    if date_from is not None:
        query = query.where(Expense.incurred_on >= date_from)
    if date_to is not None:
        query = query.where(Expense.incurred_on <= date_to)
    query = query.order_by(Expense.incurred_on.desc())
    return list((await db.execute(query)).scalars().all())


# --------------------------------------------------------------------------
# Monthly closing (read)
# --------------------------------------------------------------------------


async def get_closing_or_404(
    db: AsyncSession, *, tenant_id: uuid.UUID, closing_id: uuid.UUID
) -> MonthlyClosing:
    closing = (
        await db.execute(
            select(MonthlyClosing).where(
                MonthlyClosing.id == closing_id, MonthlyClosing.tenant_id == tenant_id
            )
        )
    ).scalar_one_or_none()
    if closing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Monthly closing not found")
    # Touch relationships so they're loaded before the response model
    # serializes them.
    _ = closing.payroll_entries, closing.partner_distributions
    return closing


# --------------------------------------------------------------------------
# Live summary (read-only -- for the Finanzas dashboard, NOT a MonthlyClosing)
# --------------------------------------------------------------------------

_VOUCHER_CONCEPT_LABEL: dict[PaymentSource, str] = {
    PaymentSource.MEMBERSHIP: "Mensualidad",
    PaymentSource.POS: "Compra en tienda",
    PaymentSource.EVENT_TICKET: "Boleta de evento",
    PaymentSource.OTHER: "Otro",
}


async def get_finance_summary(db: AsyncSession, *, tenant_id: uuid.UUID) -> dict:
    """Live, always-current numbers for the current calendar month -- unlike
    MonthlyClosing (a deliberate, immutable snapshot an admin triggers),
    this just reads current rows and recomputes on every request. Shaped to
    match exactly what FinancePage.tsx already renders (same field names
    the frontend used for its demo data), so no adapter is needed there."""

    today = today_bogota()
    period_start = date(today.year, today.month, 1)
    next_month = date(today.year + 1, 1, 1) if today.month == 12 else date(today.year, today.month + 1, 1)
    period_end = next_month - timedelta(days=1)
    period_start_dt = datetime.combine(period_start, datetime.min.time(), tzinfo=BOGOTA)
    period_end_dt = datetime.combine(period_end, datetime.max.time(), tzinfo=BOGOTA)

    payments_revenue = (
        await db.execute(
            select(func.coalesce(func.sum(Payment.amount_cents), 0)).where(
                Payment.tenant_id == tenant_id,
                Payment.status == PaymentStatus.APPROVED,
                Payment.approved_at >= period_start_dt,
                Payment.approved_at <= period_end_dt,
            )
        )
    ).scalar_one()
    sales_revenue = (
        await db.execute(
            select(func.coalesce(func.sum(Sale.quantity * Sale.unit_price_cents), 0)).where(
                Sale.tenant_id == tenant_id,
                Sale.created_at >= period_start_dt,
                Sale.created_at <= period_end_dt,
            )
        )
    ).scalar_one()
    monthly_revenue = payments_revenue + sales_revenue

    monthly_expenses = (
        await db.execute(
            select(func.coalesce(func.sum(Expense.amount_cents), 0)).where(
                Expense.tenant_id == tenant_id,
                Expense.incurred_on >= period_start,
                Expense.incurred_on <= period_end,
            )
        )
    ).scalar_one()

    coaches = (
        await db.execute(
            select(User.id, User.full_name).where(User.tenant_id == tenant_id, User.role == UserRole.COACH)
        )
    ).all()
    payroll = []
    payroll_total = 0
    for coach_id, coach_name in coaches:
        result = await calculate_payroll_for_coach(
            db, tenant_id=tenant_id, coach_id=coach_id, period_start=period_start_dt, period_end=period_end_dt
        )
        if result["amount_cents"] > 0:
            payroll.append({"id": str(coach_id), "name": coach_name, "role": "Entrenador", "amount": result["amount_cents"]})
            payroll_total += result["amount_cents"]

    net_profit = monthly_revenue - monthly_expenses - payroll_total

    revenue_by_day = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        day_start = datetime.combine(day, datetime.min.time(), tzinfo=BOGOTA)
        day_end = datetime.combine(day, datetime.max.time(), tzinfo=BOGOTA)
        day_total = (
            await db.execute(
                select(func.coalesce(func.sum(Payment.amount_cents), 0)).where(
                    Payment.tenant_id == tenant_id,
                    Payment.status == PaymentStatus.APPROVED,
                    Payment.approved_at >= day_start,
                    Payment.approved_at <= day_end,
                )
            )
        ).scalar_one()
        revenue_by_day.append(day_total)

    pending_rows = (
        await db.execute(
            select(Payment, User.full_name, MembershipPlan.name, MembershipPlan.price_cents)
            .join(User, User.id == Payment.payer_user_id, isouter=True)
            .join(MembershipPlan, MembershipPlan.id == Payment.membership_plan_id, isouter=True)
            .where(Payment.tenant_id == tenant_id, Payment.status == PaymentStatus.PENDING_REVIEW)
            .order_by(Payment.created_at.desc())
        )
    ).all()
    pending_vouchers = [
        {
            "id": str(payment.id),
            "student_name": payer_name or "Alumno sin perfil",
            "concept": _VOUCHER_CONCEPT_LABEL.get(payment.source, "Otro"),
            "amount": payment.amount_cents,
            "submitted_at": payment.created_at.isoformat(),
            "plan_name": plan_name,
            "expected_amount": plan_price,
            "has_proof": bool(payment.proof_file_key),
        }
        for payment, payer_name, plan_name, plan_price in pending_rows
    ]

    partner_rows = (
        await db.execute(
            select(PartnerProfile.id, User.full_name, PartnerProfile.equity_percentage)
            .join(User, User.id == PartnerProfile.user_id)
            .where(PartnerProfile.tenant_id == tenant_id)
        )
    ).all()
    partners = [
        {
            "id": str(partner_id),
            "name": name,
            "percentage": equity_bp / 100,
            "amount": net_profit * equity_bp // 10000,
        }
        for partner_id, name, equity_bp in partner_rows
    ]

    return {
        "monthly_revenue": monthly_revenue,
        "monthly_expenses": monthly_expenses,
        "payroll_total": payroll_total,
        "net_profit": net_profit,
        "revenue_by_day": revenue_by_day,
        "payroll": payroll,
        "pending_vouchers": pending_vouchers,
        "partners": partners,
    }
