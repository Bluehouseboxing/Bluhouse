"""The monthly close: gross income - fixed expenses - coach payroll = net
profit, split across partners by their equity_percentage. Created once per
period and never edited afterward (see MonthlyClosing docstring) -- any
correction happens via a new Expense/Payment in a later period.
"""

import uuid
from datetime import date, datetime, time, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import BOGOTA
from app.models.finance import Expense, MonthlyClosing, PartnerDistribution, Payment, PayrollEntry
from app.models.enums import PaymentStatus
from app.models.pos import Sale
from app.models.user import CoachProfile, PartnerProfile
from app.services.audit import write_audit_log
from app.services.payroll import calculate_payroll_for_coach


def _period_bounds(period_start: date, period_end: date) -> tuple[datetime, datetime]:
    start_dt = datetime.combine(period_start, time.min, tzinfo=BOGOTA)
    end_dt = datetime.combine(period_end, time.max, tzinfo=BOGOTA)
    return start_dt, end_dt


async def close_month(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    period_start: date,
    period_end: date,
    closed_by_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> MonthlyClosing:
    existing = (
        await db.execute(
            select(MonthlyClosing).where(
                MonthlyClosing.tenant_id == tenant_id,
                MonthlyClosing.period_start == period_start,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A monthly closing already exists for this period",
        )

    period_start_dt, period_end_dt = _period_bounds(period_start, period_end)

    # gross_income: we use Payment.approved_at (not created_at) because a
    # payment approved in this period is the one that actually counts as
    # revenue recognized in this period's books, regardless of when the
    # comprobante was originally uploaded (it could have sat PENDING_REVIEW
    # for days, possibly crossing a month boundary).
    approved_payments = list(
        (
            await db.execute(
                select(Payment).where(
                    Payment.tenant_id == tenant_id,
                    Payment.status == PaymentStatus.APPROVED,
                    Payment.approved_at >= period_start_dt,
                    Payment.approved_at <= period_end_dt,
                )
            )
        )
        .scalars()
        .all()
    )
    payments_total_cents = sum(payment.amount_cents for payment in approved_payments)

    sales = list(
        (
            await db.execute(
                select(Sale).where(
                    Sale.tenant_id == tenant_id,
                    Sale.created_at >= period_start_dt,
                    Sale.created_at <= period_end_dt,
                )
            )
        )
        .scalars()
        .all()
    )
    sales_total_cents = sum(sale.quantity * sale.unit_price_cents for sale in sales)

    gross_income_cents = payments_total_cents + sales_total_cents

    expenses = list(
        (
            await db.execute(
                select(Expense).where(
                    Expense.tenant_id == tenant_id,
                    Expense.incurred_on >= period_start,
                    Expense.incurred_on <= period_end,
                )
            )
        )
        .scalars()
        .all()
    )
    fixed_expenses_cents = sum(expense.amount_cents for expense in expenses)

    coach_profiles = list(
        (
            await db.execute(
                select(CoachProfile).where(CoachProfile.tenant_id == tenant_id)
            )
        )
        .scalars()
        .all()
    )

    payroll_entries: list[PayrollEntry] = []
    payroll_total_cents = 0
    for coach_profile in coach_profiles:
        result = await calculate_payroll_for_coach(
            db,
            tenant_id=tenant_id,
            coach_id=coach_profile.user_id,
            period_start=period_start_dt,
            period_end=period_end_dt,
        )
        payroll_total_cents += result["amount_cents"]
        payroll_entries.append(
            PayrollEntry(
                tenant_id=tenant_id,
                coach_id=coach_profile.user_id,
                classes_taught=result["classes_taught"],
                students_attended_total=result["students_attended_total"],
                amount_cents=result["amount_cents"],
            )
        )

    net_profit_cents = gross_income_cents - fixed_expenses_cents - payroll_total_cents

    partner_profiles = list(
        (
            await db.execute(
                select(PartnerProfile).where(PartnerProfile.tenant_id == tenant_id)
            )
        )
        .scalars()
        .all()
    )

    partner_distributions: list[PartnerDistribution] = []
    distributed_so_far = 0
    for index, partner_profile in enumerate(partner_profiles):
        is_last = index == len(partner_profiles) - 1
        if is_last:
            # Give the last partner whatever remains so the sum always
            # equals net_profit_cents exactly -- integer division on the
            # earlier partners can otherwise leave a residual cent or two
            # unallocated.
            amount_cents = net_profit_cents - distributed_so_far
        else:
            amount_cents = (net_profit_cents * partner_profile.equity_percentage) // 10000
            distributed_so_far += amount_cents

        partner_distributions.append(
            PartnerDistribution(
                tenant_id=tenant_id,
                partner_id=partner_profile.user_id,
                equity_percentage_snapshot=partner_profile.equity_percentage,
                amount_cents=amount_cents,
            )
        )

    closing = MonthlyClosing(
        tenant_id=tenant_id,
        period_start=period_start,
        period_end=period_end,
        gross_income_cents=gross_income_cents,
        fixed_expenses_cents=fixed_expenses_cents,
        payroll_total_cents=payroll_total_cents,
        net_profit_cents=net_profit_cents,
        closed_by_user_id=closed_by_user_id,
    )
    closing.payroll_entries = payroll_entries
    closing.partner_distributions = partner_distributions

    db.add(closing)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=closed_by_user_id,
        actor_ip=actor_ip,
        action="MONTHLY_CLOSING_CREATED",
        entity_type="MonthlyClosing",
        entity_id=closing.id,
        after_state={
            "gross_income_cents": gross_income_cents,
            "fixed_expenses_cents": fixed_expenses_cents,
            "payroll_total_cents": payroll_total_cents,
            "net_profit_cents": net_profit_cents,
        },
    )
    await db.commit()

    reloaded = (
        await db.execute(
            select(MonthlyClosing)
            .where(MonthlyClosing.id == closing.id)
            .execution_options(populate_existing=True)
        )
    ).scalar_one()
    # Touch relationships so they're loaded before the session closes.
    _ = reloaded.payroll_entries, reloaded.partner_distributions
    return reloaded
