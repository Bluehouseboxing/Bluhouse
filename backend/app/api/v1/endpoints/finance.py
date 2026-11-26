import uuid
from datetime import date

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, Query, Request, Response, UploadFile, status
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip
from app.core.security import CurrentUser, UserRole, require_admin_with_mfa, require_roles
from app.db.session import get_db
from app.models.enums import PaymentMethod, PaymentSource, PaymentStatus
from app.schemas.me import MyPayment
from app.services.me import my_payments
from app.schemas.finance import (
    ExpenseCreate,
    ExpenseResponse,
    FinanceSummaryResponse,
    MonthlyClosingCreate,
    MonthlyClosingResponse,
    PaymentApproveRequest,
    PaymentCreate,
    PaymentRejectRequest,
    PaymentResponse,
)
from app.services.finance import (
    approve_payment,
    create_expense,
    create_payment,
    get_closing_or_404,
    get_finance_summary,
    get_payment_proof,
    list_expenses,
    list_payments,
    reject_payment,
)
from app.services.image_validation import MAX_PROOF_IMAGE_BYTES
from app.services.monthly_closing import close_month

router = APIRouter()


@router.get("/summary", response_model=FinanceSummaryResponse)
async def get_summary_route(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> FinanceSummaryResponse:
    summary = await get_finance_summary(db, tenant_id=current_user.tenant_id)
    return FinanceSummaryResponse.model_validate(summary)


# --------------------------------------------------------------------------
# Payments
# --------------------------------------------------------------------------


@router.post("/payments", response_model=PaymentResponse)
async def post_payment(
    request: Request,
    source: PaymentSource = Form(...),
    method: PaymentMethod = Form(...),
    amount_cents: int = Form(..., gt=0),
    payer_user_id: uuid.UUID | None = Form(default=None),
    membership_plan_id: uuid.UUID | None = Form(default=None),
    notes: str | None = Form(default=None),
    proof_file: UploadFile = File(...),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key", min_length=8, max_length=80),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(
        require_roles(UserRole.SUPERADMIN, UserRole.PARTNER, UserRole.COACH, UserRole.STUDENT)
    ),
) -> PaymentResponse:
    # Re-validated against the schema so the multipart form surface stays
    # exactly as strict as a JSON body would be (extra="forbid" semantics
    # are naturally enforced here since every accepted field is explicit).
    # Wrapped in try/except because constructing a model directly (instead
    # of letting FastAPI parse a JSON body into it) bypasses FastAPI's own
    # automatic 422 handling -- without this, a bad multipart form crashed
    # with an opaque 500 instead of a normal validation error.
    # Un alumno solo registra pagos a su propio nombre; ignorar el payer_user_id del formulario evita
    # que cargue pagos (y membresías) a la cuenta de otro.
    if current_user.role == UserRole.STUDENT:
        payer_user_id = current_user.id

    try:
        body = PaymentCreate(
            source=source,
            method=method,
            amount_cents=amount_cents,
            payer_user_id=payer_user_id,
            membership_plan_id=membership_plan_id,
            notes=notes,
        )
    except ValidationError as exc:
        # `exc.errors()` includes raw non-JSON-serializable objects (the
        # UUID/enum values themselves in 'input', a ValueError in 'ctx') --
        # passing it straight to HTTPException.detail crashed the response
        # encoder with a SECOND 500 while trying to report the first error.
        detail = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=detail) from exc
    # Se lee a lo sumo el tope + 1 byte: un archivo enorme no se carga entero en memoria.
    file_bytes = await proof_file.read(MAX_PROOF_IMAGE_BYTES + 1)
    if len(file_bytes) > MAX_PROOF_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds the 3MB limit")
    payment = await create_payment(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        file_bytes=file_bytes,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
        idempotency_key=idempotency_key,
    )
    return PaymentResponse.model_validate(payment)


@router.get("/payments/mine", response_model=list[MyPayment])
async def get_my_payments(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.STUDENT)),
) -> list[MyPayment]:
    rows = await my_payments(db, tenant_id=current_user.tenant_id, user_id=current_user.id)
    return [MyPayment(**row) for row in rows]


@router.get("/payments", response_model=list[PaymentResponse])
async def get_payments(
    status_filter: PaymentStatus | None = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> list[PaymentResponse]:
    payments = await list_payments(db, tenant_id=current_user.tenant_id, status_filter=status_filter)
    return [PaymentResponse.model_validate(payment) for payment in payments]


@router.get("/payments/{payment_id}/proof")
async def get_proof(
    payment_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> Response:
    data, content_type = await get_payment_proof(db, tenant_id=current_user.tenant_id, payment_id=payment_id)
    # Documento financiero con datos personales: nunca cacheable ni interpretable como otro tipo.
    return Response(
        content=data,
        media_type=content_type,
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "inline"},
    )


@router.post("/payments/{payment_id}/approve", response_model=PaymentResponse)
async def post_payment_approve(
    request: Request,
    payment_id: uuid.UUID,
    body: PaymentApproveRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin_with_mfa),
) -> PaymentResponse:
    payment = await approve_payment(
        db,
        tenant_id=current_user.tenant_id,
        payment_id=payment_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return PaymentResponse.model_validate(payment)


@router.post("/payments/{payment_id}/reject", response_model=PaymentResponse)
async def post_payment_reject(
    request: Request,
    payment_id: uuid.UUID,
    body: PaymentRejectRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin_with_mfa),
) -> PaymentResponse:
    payment = await reject_payment(
        db,
        tenant_id=current_user.tenant_id,
        payment_id=payment_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return PaymentResponse.model_validate(payment)


# --------------------------------------------------------------------------
# Expenses
# --------------------------------------------------------------------------


@router.post("/expenses", response_model=ExpenseResponse)
async def post_expense(
    request: Request,
    body: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> ExpenseResponse:
    expense = await create_expense(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return ExpenseResponse.model_validate(expense)


@router.get("/expenses", response_model=list[ExpenseResponse])
async def get_expenses(
    date_from: date | None = Query(default=None),
    date_to: date | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> list[ExpenseResponse]:
    expenses = await list_expenses(
        db, tenant_id=current_user.tenant_id, date_from=date_from, date_to=date_to
    )
    return [ExpenseResponse.model_validate(expense) for expense in expenses]


# --------------------------------------------------------------------------
# Monthly closing
# --------------------------------------------------------------------------


@router.post("/closings/monthly", response_model=MonthlyClosingResponse)
async def post_monthly_closing(
    request: Request,
    body: MonthlyClosingCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin_with_mfa),
) -> MonthlyClosingResponse:
    closing = await close_month(
        db,
        tenant_id=current_user.tenant_id,
        period_start=body.period_start,
        period_end=body.period_end,
        closed_by_user_id=current_user.id,
        actor_ip=client_ip(request),
    )
    return MonthlyClosingResponse.model_validate(closing)


@router.get("/closings/{closing_id}", response_model=MonthlyClosingResponse)
async def get_monthly_closing(
    closing_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> MonthlyClosingResponse:
    closing = await get_closing_or_404(db, tenant_id=current_user.tenant_id, closing_id=closing_id)
    return MonthlyClosingResponse.model_validate(closing)
