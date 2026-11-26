import uuid
from datetime import date, datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.class_session import Booking, ClassSession
from app.core.timezone import BOGOTA, today_bogota
from app.models.enums import BookingStatus, MembershipStatus, SlotMode
from app.models.membership import Membership
from app.models.user import StudentProfile
from app.services.audit import write_audit_log


async def _capacity_for(session: ClassSession) -> int:
    if session.slot_mode == SlotMode.BAGS_ONLY:
        return session.capacity_bags or 0
    if session.slot_mode == SlotMode.HEADCOUNT:
        return session.capacity_headcount or 0
    # HYBRID: a bag seat and a headcount seat are the same pool size-wise
    # today -- the finer split (how many of each) is a product decision
    # for the class-creation UI, not the locking logic here.
    return (session.capacity_bags or 0) + (session.capacity_headcount or 0)


async def active_membership(
    db: AsyncSession, *, tenant_id: uuid.UUID, student_id: uuid.UUID, on_date: date | None = None
) -> Membership | None:
    """Membresía ACTIVA que cubre `on_date` (por defecto hoy, calendario de Bogotá), la de mayor vencimiento.
    Para reservar se pasa la fecha de la CLASE: con la membresía vigente hoy no se reservan clases posteriores al vencimiento."""
    return (
        await db.execute(
            select(Membership)
            .options(selectinload(Membership.plan))
            .where(
                Membership.tenant_id == tenant_id,
                Membership.student_id == student_id,
                Membership.status == MembershipStatus.ACTIVE,
                Membership.expires_on >= (on_date or today_bogota()),
            )
            .order_by(Membership.expires_on.desc())
            .limit(1)
        )
    ).scalar_one_or_none()


async def reserve_class(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    student_id: uuid.UUID,
    class_session_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Booking:
    """Locks the ClassSession row and the StudentProfile row with
    `SELECT ... FOR UPDATE` inside one transaction, so two simultaneous
    requests for the last bag -- or a student with exactly one credit left
    double-tapping "reservar" -- can never both succeed. The second request
    blocks on the row lock until the first commits, then re-reads the
    now-updated counts."""

    class_session = (
        await db.execute(
            select(ClassSession)
            .where(ClassSession.id == class_session_id, ClassSession.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if class_session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found")

    if class_session.starts_at <= datetime.now(timezone.utc):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Class already started")

    student = (
        await db.execute(
            select(StudentProfile)
            .where(StudentProfile.user_id == student_id, StudentProfile.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if student is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found")

    # Un alumno con programas inscritos solo reserva clases de esos programas (p. ej. no entra a BOX_KIDS).
    if student.enrolled_programs and class_session.program not in student.enrolled_programs:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enrolled in this program")

    membership = await active_membership(
        db, tenant_id=tenant_id, student_id=student_id, on_date=class_session.starts_at.astimezone(BOGOTA).date()
    )
    if membership is None:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="No active membership")
    # classes_included NULL = plan ilimitado: no consume ni exige créditos.
    unlimited = membership.plan.classes_included is None
    if not unlimited and student.classes_remaining <= 0:
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="No classes remaining")

    existing = (
        await db.execute(
            select(Booking).where(
                Booking.class_session_id == class_session_id,
                Booking.student_id == student_id,
                Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.WAITLISTED]),
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Already booked into this class")

    confirmed_count = (
        await db.execute(
            select(func.count())
            .select_from(Booking)
            .where(
                Booking.class_session_id == class_session_id,
                Booking.status == BookingStatus.CONFIRMED,
            )
        )
    ).scalar_one()

    capacity = await _capacity_for(class_session)
    is_full = confirmed_count >= capacity

    if is_full:
        waitlist_count = (
            await db.execute(
                select(func.count())
                .select_from(Booking)
                .where(
                    Booking.class_session_id == class_session_id,
                    Booking.status == BookingStatus.WAITLISTED,
                )
            )
        ).scalar_one()
        booking = Booking(
            tenant_id=tenant_id,
            class_session_id=class_session_id,
            student_id=student_id,
            status=BookingStatus.WAITLISTED,
            waitlist_position=waitlist_count + 1,
        )
        db.add(booking)
        await db.flush()
        await write_audit_log(
            db,
            tenant_id=tenant_id,
            actor_user_id=student_id,
            actor_ip=actor_ip,
            action="BOOKING_WAITLISTED",
            entity_type="Booking",
            entity_id=booking.id,
        )
        await db.commit()
        return booking

    if not unlimited:
        student.classes_remaining -= 1
    booking = Booking(
        tenant_id=tenant_id,
        class_session_id=class_session_id,
        student_id=student_id,
        status=BookingStatus.CONFIRMED,
        credit_consumed=not unlimited,
    )
    db.add(booking)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=student_id,
        actor_ip=actor_ip,
        action="BOOKING_CONFIRMED",
        entity_type="Booking",
        entity_id=booking.id,
        after_state={"classes_remaining": student.classes_remaining},
    )
    await db.commit()
    return booking


async def cancel_booking(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    student_id: uuid.UUID,
    booking_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Booking:
    booking = (
        await db.execute(
            select(Booking)
            .where(Booking.id == booking_id, Booking.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if booking is None or booking.student_id != student_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    if booking.status not in (BookingStatus.CONFIRMED, BookingStatus.WAITLISTED):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking cannot be cancelled")

    class_session = (
        await db.execute(
            select(ClassSession)
            .where(ClassSession.id == booking.class_session_id)
            .with_for_update()
        )
    ).scalar_one()

    hours_until_class = (class_session.starts_at - datetime.now(timezone.utc)).total_seconds() / 3600
    was_confirmed = booking.status == BookingStatus.CONFIRMED

    booking.status = BookingStatus.CANCELLED
    booking.cancelled_at = datetime.now(timezone.utc)

    # Late cancellation on a confirmed spot burns the credit (per spec:
    # cancelling inside the window counts as the class). A waitlisted
    # booking never consumed a credit, so there's nothing to burn.
    if was_confirmed and hours_until_class < class_session.cancellation_window_hours:
        refund_credit = False
    else:
        refund_credit = was_confirmed and booking.credit_consumed

    if refund_credit:
        student = (
            await db.execute(
                select(StudentProfile)
                .where(StudentProfile.user_id == student_id, StudentProfile.tenant_id == tenant_id)
                .with_for_update()
            )
        ).scalar_one()
        student.classes_remaining += 1

    if was_confirmed:
        await _promote_first_waitlisted(db, class_session=class_session, actor_ip=actor_ip)

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=student_id,
        actor_ip=actor_ip,
        action="BOOKING_CANCELLED",
        entity_type="Booking",
        entity_id=booking.id,
        after_state={"refunded_credit": refund_credit},
    )
    await db.commit()
    return booking


async def _promote_first_waitlisted(db: AsyncSession, *, class_session: ClassSession, actor_ip: str | None) -> None:
    next_in_line = (
        await db.execute(
            select(Booking)
            .where(
                Booking.class_session_id == class_session.id,
                Booking.status == BookingStatus.WAITLISTED,
            )
            .order_by(Booking.waitlist_position.asc())
            .with_for_update()
            .limit(1)
        )
    ).scalar_one_or_none()
    if next_in_line is None:
        return

    student = (
        await db.execute(
            select(StudentProfile)
            .where(StudentProfile.user_id == next_in_line.student_id, StudentProfile.tenant_id == class_session.tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if student is None:
        return
    membership = await active_membership(
        db,
        tenant_id=class_session.tenant_id,
        student_id=next_in_line.student_id,
        on_date=class_session.starts_at.astimezone(BOGOTA).date(),
    )
    if membership is None:
        return  # membresía vencida mientras esperaba: se queda en lista para que el staff decida
    unlimited = membership.plan.classes_included is None
    if not unlimited and student.classes_remaining <= 0:
        # Can't auto-promote without a credit; leave on the waitlist for
        # staff to handle manually (and so they don't lose their place).
        return

    if not unlimited:
        student.classes_remaining -= 1
    next_in_line.status = BookingStatus.CONFIRMED
    next_in_line.credit_consumed = not unlimited
    next_in_line.waitlist_position = None

    await write_audit_log(
        db,
        tenant_id=class_session.tenant_id,
        actor_user_id=next_in_line.student_id,
        actor_ip=actor_ip,
        action="BOOKING_PROMOTED_FROM_WAITLIST",
        entity_type="Booking",
        entity_id=next_in_line.id,
    )


async def check_in(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    coach_id: uuid.UUID,
    booking_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Booking:
    booking = (
        await db.execute(
            select(Booking)
            .where(Booking.id == booking_id, Booking.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if booking is None or booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Booking not eligible for check-in")

    booking.status = BookingStatus.ATTENDED
    booking.checked_in_at = datetime.now(timezone.utc)

    student = (
        await db.execute(
            select(StudentProfile)
            .where(StudentProfile.user_id == booking.student_id, StudentProfile.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one()
    student.last_attendance_date = booking.checked_in_at.date()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=coach_id,
        actor_ip=actor_ip,
        action="BOOKING_CHECKED_IN",
        entity_type="Booking",
        entity_id=booking.id,
    )
    await db.commit()
    return booking
