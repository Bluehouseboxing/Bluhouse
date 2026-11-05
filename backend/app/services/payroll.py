"""Coach payroll calculation for a given period.

Pure calculation -- nothing here persists a row. `monthly_closing.py` calls
`calculate_payroll_for_coach` once per coach and turns the result into a
`PayrollEntry` as part of the closing transaction.
"""

import uuid
from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.class_session import Booking, ClassSession
from app.models.enums import BookingStatus
from app.models.user import CoachProfile


async def calculate_payroll_for_coach(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    coach_id: uuid.UUID,
    period_start: datetime,
    period_end: datetime,
) -> dict:
    """Returns {classes_taught, students_attended_total, amount_cents} for
    one coach over [period_start, period_end].

    - classes_taught: distinct ClassSession rows taught by this coach in
      the period that have at least one ATTENDED booking.
    - students_attended_total: total count of ATTENDED bookings across
      those classes.
    - amount_cents: rate_per_class_cents * classes_taught +
      rate_per_student_cents * students_attended_total, plus
      occupancy_bonus_cents once if average occupancy (students attended /
      average capacity across the taught classes) exceeds the coach's
      occupancy_bonus_threshold_pct.
    """

    coach_profile = (
        await db.execute(
            select(CoachProfile).where(
                CoachProfile.user_id == coach_id, CoachProfile.tenant_id == tenant_id
            )
        )
    ).scalar_one_or_none()
    if coach_profile is None:
        return {"classes_taught": 0, "students_attended_total": 0, "amount_cents": 0}

    # Classes taught: distinct ClassSession ids by this coach, in the
    # period, that have at least one ATTENDED booking.
    classes_query = (
        select(ClassSession)
        .join(Booking, Booking.class_session_id == ClassSession.id)
        .where(
            ClassSession.tenant_id == tenant_id,
            ClassSession.coach_id == coach_id,
            ClassSession.starts_at >= period_start,
            ClassSession.starts_at <= period_end,
            Booking.status == BookingStatus.ATTENDED,
        )
        .distinct()
    )
    taught_sessions = list((await db.execute(classes_query)).scalars().all())
    classes_taught = len(taught_sessions)

    if classes_taught == 0:
        return {"classes_taught": 0, "students_attended_total": 0, "amount_cents": 0}

    session_ids = [session.id for session in taught_sessions]

    students_attended_total = (
        await db.execute(
            select(func.count())
            .select_from(Booking)
            .where(
                Booking.class_session_id.in_(session_ids),
                Booking.status == BookingStatus.ATTENDED,
            )
        )
    ).scalar_one()

    amount_cents = (
        classes_taught * coach_profile.rate_per_class_cents
        + students_attended_total * coach_profile.rate_per_student_cents
    )

    # "Average capacity" simplified to capacity_bags + capacity_headcount
    # per session, as the spec allows, averaged across the taught classes.
    total_capacity = sum(
        (session.capacity_bags or 0) + (session.capacity_headcount or 0)
        for session in taught_sessions
    )
    average_capacity = total_capacity / classes_taught if classes_taught else 0
    denominator = classes_taught * average_capacity
    occupancy_pct = (students_attended_total / denominator * 100) if denominator > 0 else 0

    if occupancy_pct > coach_profile.occupancy_bonus_threshold_pct:
        amount_cents += coach_profile.occupancy_bonus_cents

    return {
        "classes_taught": classes_taught,
        "students_attended_total": students_attended_total,
        "amount_cents": amount_cents,
    }
