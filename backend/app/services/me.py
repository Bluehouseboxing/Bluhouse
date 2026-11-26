"""Datos "mios" para los paneles de Alumno y Coach (todo scoped al usuario autenticado y a su tenant)."""

import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import BOGOTA, today_bogota
from app.models.class_session import Booking, ClassSession
from app.models.enums import BookingStatus, PaymentStatus, RiskLevel, UserRole
from app.models.finance import Payment
from app.models.membership import MembershipPlan
from app.models.user import StudentProfile, User
from app.services.bookings import active_membership
from app.services.payroll import calculate_payroll_for_coach


async def my_upcoming_bookings(db: AsyncSession, *, tenant_id: uuid.UUID, student_id: uuid.UUID) -> list[dict]:
    rows = (
        await db.execute(
            select(Booking, ClassSession, User.full_name)
            .join(ClassSession, ClassSession.id == Booking.class_session_id)
            .join(User, User.id == ClassSession.coach_id)
            .where(
                Booking.tenant_id == tenant_id,
                Booking.student_id == student_id,
                Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.WAITLISTED]),
                ClassSession.starts_at >= datetime.now(timezone.utc),
            )
            .order_by(ClassSession.starts_at)
        )
    ).all()
    now = datetime.now(timezone.utc)
    return [
        {
            "id": str(b.id),
            "class_id": str(c.id),
            "class_name": c.title,
            "starts_at": c.starts_at,
            "status": b.status.value,
            "coach_name": coach_name,
            # Misma regla que cancel_booking: dentro de la ventana, un cupo confirmado pierde el credito.
            "cancel_refunds_credit": b.status != BookingStatus.CONFIRMED
            or (c.starts_at - now).total_seconds() / 3600 >= c.cancellation_window_hours,
            "cancellation_window_hours": c.cancellation_window_hours,
        }
        for b, c, coach_name in rows
    ]


def _streak_weeks(attended_days: list[date], today: date) -> int:
    """Semanas (lunes a domingo) consecutivas con al menos una asistencia, contando hacia atras.
    La semana en curso no rompe la racha si todavia no entrena en ella."""
    weeks = {d - timedelta(days=d.weekday()) for d in attended_days}
    current = today - timedelta(days=today.weekday())
    if current not in weeks:
        current -= timedelta(weeks=1)
    streak = 0
    while current in weeks:
        streak += 1
        current -= timedelta(weeks=1)
    return streak


async def student_me(db: AsyncSession, *, tenant_id: uuid.UUID, user_id: uuid.UUID) -> dict:
    row = (
        await db.execute(
            select(User, StudentProfile)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(User.id == user_id, User.tenant_id == tenant_id)
        )
    ).one_or_none()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Student profile not found")
    user, profile = row

    membership = await active_membership(db, tenant_id=tenant_id, student_id=user_id)
    today = today_bogota()

    attended_at = (
        await db.execute(
            select(Booking.checked_in_at).where(
                Booking.tenant_id == tenant_id,
                Booking.student_id == user_id,
                Booking.status == BookingStatus.ATTENDED,
                Booking.checked_in_at.is_not(None),
            )
        )
    ).scalars().all()
    attended_days = [a.astimezone(BOGOTA).date() for a in attended_at]

    return {
        "full_name": user.full_name,
        "classes_remaining": profile.classes_remaining,
        "unlimited": bool(membership and membership.plan.classes_included is None),
        "plan_name": membership.plan.name if membership else None,
        "membership_expires_on": membership.expires_on if membership else None,
        "membership_active": membership is not None,
        "last_attendance_on": profile.last_attendance_date,
        "risk": profile.risk_level.value,
        "enrolled_programs": [p.value for p in profile.enrolled_programs],
        "attended_last_30_days": sum(1 for d in attended_days if (today - d).days <= 30),
        "streak_weeks": _streak_weeks(attended_days, today),
    }


async def class_roster(
    db: AsyncSession, *, tenant_id: uuid.UUID, class_id: uuid.UUID, viewer_id: uuid.UUID, viewer_role: UserRole
) -> list[dict]:
    session = (
        await db.execute(select(ClassSession).where(ClassSession.id == class_id, ClassSession.tenant_id == tenant_id))
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Class not found")
    # Un coach solo ve la lista de SUS clases (datos personales de alumnos ajenos a su grupo no le corresponden).
    if viewer_role == UserRole.COACH and session.coach_id != viewer_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your class")

    rows = (
        await db.execute(
            select(Booking, User.full_name)
            .join(User, User.id == Booking.student_id)
            .where(
                Booking.tenant_id == tenant_id,
                Booking.class_session_id == class_id,
                Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.WAITLISTED, BookingStatus.ATTENDED]),
            )
            .order_by(Booking.status, Booking.waitlist_position, User.full_name)
        )
    ).all()
    return [
        {
            "booking_id": b.id,
            "student_id": b.student_id,
            "student_name": name,
            "status": b.status.value,
            "waitlist_position": b.waitlist_position,
            "checked_in_at": b.checked_in_at,
        }
        for b, name in rows
    ]


async def coach_me(db: AsyncSession, *, tenant_id: uuid.UUID, coach_id: uuid.UUID) -> dict:
    today = today_bogota()
    month_start = datetime(today.year, today.month, 1, tzinfo=BOGOTA)
    now = datetime.now(timezone.utc)
    payroll = await calculate_payroll_for_coach(
        db, tenant_id=tenant_id, coach_id=coach_id, period_start=month_start, period_end=now
    )

    # Alumnos con riesgo que reservaron o asistieron a clases de este coach en los ultimos 30 dias.
    since = now - timedelta(days=30)
    rows = (
        await db.execute(
            select(User, StudentProfile)
            .join(StudentProfile, StudentProfile.user_id == User.id)
            .where(
                User.tenant_id == tenant_id,
                User.is_active.is_(True),
                StudentProfile.risk_level != RiskLevel.GREEN,
                User.id.in_(
                    select(Booking.student_id)
                    .join(ClassSession, ClassSession.id == Booking.class_session_id)
                    .where(
                        Booking.tenant_id == tenant_id,
                        ClassSession.coach_id == coach_id,
                        ClassSession.starts_at >= since,
                        Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.ATTENDED, BookingStatus.NO_SHOW]),
                    )
                ),
            )
            .order_by(StudentProfile.risk_level.desc(), User.full_name)
        )
    ).all()

    return {
        "classes_this_month": payroll["classes_taught"],
        "students_this_month": payroll["students_attended_total"],
        "payroll_estimate_cents": payroll["amount_cents"],
        "students_at_risk": [
            {
                "id": str(u.id),
                "full_name": u.full_name,
                "phone_e164": u.phone_e164,
                "risk": p.risk_level.value,
                "last_attendance_on": p.last_attendance_date,
            }
            for u, p in rows
        ],
    }


async def my_payments(db: AsyncSession, *, tenant_id: uuid.UUID, user_id: uuid.UUID, limit: int = 20) -> list[dict]:
    """Pagos que el alumno registro (o que se registraron a su nombre): sirve para que sepa si ya lo revisaron."""
    rows = (
        await db.execute(
            select(Payment, MembershipPlan.name)
            .join(MembershipPlan, MembershipPlan.id == Payment.membership_plan_id, isouter=True)
            .where(Payment.tenant_id == tenant_id, Payment.payer_user_id == user_id)
            .order_by(Payment.created_at.desc())
            .limit(limit)
        )
    ).all()
    return [
        {
            "id": str(p.id),
            "status": p.status.value,
            "method": p.method.value,
            "amount_cents": p.amount_cents,
            "plan_name": plan_name,
            "created_at": p.created_at,
            "approved_at": p.approved_at,
            "rejection_note": p.notes if p.status == PaymentStatus.REJECTED else None,
        }
        for p, plan_name in rows
    ]
