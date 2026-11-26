"""Live summary for the SUPERADMIN/PARTNER Dashboard KPI row.

Field names are deliberately camelCase (unlike the rest of this snake_case
codebase) to match the frontend's DemoDashboard shape exactly, the same way
`get_finance_summary` matches DemoFinanceSummary -- zero adapter needed on
the client for either.
"""

import uuid
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import BOGOTA, today_bogota
from app.models.crm import Lead
from app.models.class_session import ClassSession
from app.models.enums import PaymentStatus, RiskLevel, UserRole
from app.models.finance import Payment
from app.models.user import StudentProfile, User
from app.services.finance import get_finance_summary


async def _leads_created_in(db: AsyncSession, *, tenant_id: uuid.UUID, start: date, end: date) -> int:
    start_dt = datetime.combine(start, datetime.min.time(), tzinfo=BOGOTA)
    end_dt = datetime.combine(end, datetime.max.time(), tzinfo=BOGOTA)
    return (
        await db.execute(
            select(func.count())
            .select_from(Lead)
            .where(Lead.tenant_id == tenant_id, Lead.created_at >= start_dt, Lead.created_at <= end_dt)
        )
    ).scalar_one()


async def _revenue_in(db: AsyncSession, *, tenant_id: uuid.UUID, start: date, end: date) -> int:
    start_dt = datetime.combine(start, datetime.min.time(), tzinfo=BOGOTA)
    end_dt = datetime.combine(end, datetime.max.time(), tzinfo=BOGOTA)
    return (
        await db.execute(
            select(func.coalesce(func.sum(Payment.amount_cents), 0)).where(
                Payment.tenant_id == tenant_id,
                Payment.status == PaymentStatus.APPROVED,
                Payment.approved_at >= start_dt,
                Payment.approved_at <= end_dt,
            )
        )
    ).scalar_one()


def _pct_change(current: int, previous: int) -> float:
    if previous == 0:
        return 0.0 if current == 0 else 1.0
    return (current - previous) / previous


async def get_dashboard_summary(db: AsyncSession, *, tenant_id: uuid.UUID) -> dict:
    today = today_bogota()
    period_start = date(today.year, today.month, 1)
    next_month = date(today.year + 1, 1, 1) if today.month == 12 else date(today.year, today.month + 1, 1)
    period_end = next_month - timedelta(days=1)

    if today.month == 1:
        prev_month_end = date(today.year - 1, 12, 31)
        prev_month_start = date(today.year - 1, 12, 1)
    else:
        prev_month_end = period_start - timedelta(days=1)
        prev_month_start = date(prev_month_end.year, prev_month_end.month, 1)

    finance = await get_finance_summary(db, tenant_id=tenant_id)

    active_students = (
        await db.execute(
            select(func.count())
            .select_from(User)
            .where(User.tenant_id == tenant_id, User.role == UserRole.STUDENT, User.is_active.is_(True))
        )
    ).scalar_one()

    classes_today_start = datetime.combine(today, datetime.min.time(), tzinfo=BOGOTA)
    classes_today_end = datetime.combine(today, datetime.max.time(), tzinfo=BOGOTA)
    classes_today = (
        await db.execute(
            select(func.count())
            .select_from(ClassSession)
            .where(
                ClassSession.tenant_id == tenant_id,
                ClassSession.starts_at >= classes_today_start,
                ClassSession.starts_at <= classes_today_end,
            )
        )
    ).scalar_one()

    new_leads = await _leads_created_in(db, tenant_id=tenant_id, start=period_start, end=period_end)
    new_leads_prev = await _leads_created_in(db, tenant_id=tenant_id, start=prev_month_start, end=prev_month_end)

    revenue_prev = await _revenue_in(db, tenant_id=tenant_id, start=prev_month_start, end=prev_month_end)

    risk_rows = (
        await db.execute(
            select(StudentProfile.risk_level, func.count())
            .where(StudentProfile.tenant_id == tenant_id)
            .group_by(StudentProfile.risk_level)
        )
    ).all()
    risk_counts = {level.value: 0 for level in RiskLevel}
    total_students_with_profile = 0
    for level, count in risk_rows:
        risk_counts[level.value] = count
        total_students_with_profile += count

    # Retencion simplificada: % de alumnos "al dia" (semaforo verde) sobre el
    # total con perfil. Es un proxy razonable sin una metrica historica de
    # cohortes todavia -- documentado aqui para no confundirlo con una tasa
    # de retencion real mes-a-mes, que requeriria guardar snapshots.
    retention_rate = (
        risk_counts[RiskLevel.GREEN.value] / total_students_with_profile if total_students_with_profile > 0 else 0.0
    )

    return {
        "activeStudents": active_students,
        "classesToday": classes_today,
        "monthlyRevenue": finance["monthly_revenue"],
        "newLeads": new_leads,
        "retentionRate": retention_rate,
        "variation": {
            # Sin una foto historica de alumnos activos/retencion de meses
            # anteriores todavia (se resolveria guardando un snapshot en
            # cada MonthlyClosing), estas dos quedan en 0 en vez de inventar
            # un numero -- las otras dos si se pueden comparar mes a mes.
            "activeStudents": 0.0,
            "monthlyRevenue": _pct_change(finance["monthly_revenue"], revenue_prev),
            "newLeads": _pct_change(new_leads, new_leads_prev),
            "retentionRate": 0.0,
        },
        "riskCounts": risk_counts,
        "revenueByDay": finance["revenue_by_day"],
    }
