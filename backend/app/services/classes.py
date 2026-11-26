import calendar
import uuid
from datetime import date, datetime, timedelta, timezone

from app.core.timezone import BOGOTA, today_bogota

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.class_session import Booking, ClassSession
from app.models.class_template import ClassTemplate
from app.models.enums import BookingStatus, ProgramTrack
from app.models.user import User
from app.schemas.classes import ClassSessionCreate, ClassTemplateCreate
from app.services.audit import write_audit_log

# --------------------------------------------------------------------------
# One-off sessions
# --------------------------------------------------------------------------


async def create_class_session(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: ClassSessionCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> ClassSession:
    session = ClassSession(
        tenant_id=tenant_id,
        coach_id=body.coach_id,
        title=body.title,
        program=body.program,
        starts_at=body.starts_at,
        ends_at=body.ends_at,
        slot_mode=body.slot_mode,
        capacity_bags=body.capacity_bags,
        capacity_headcount=body.capacity_headcount,
        cancellation_window_hours=body.cancellation_window_hours,
    )
    db.add(session)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="CLASS_SESSION_CREATED",
        entity_type="ClassSession",
        entity_id=session.id,
    )
    await db.commit()
    return session


async def list_class_sessions(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    coach_id: uuid.UUID | None = None,
    program: ProgramTrack | None = None,
) -> list[dict]:
    """Returns sessions with their live confirmed/waitlist counts attached
    -- the frontend's occupancy bars need these, and computing them here
    (one GROUP BY instead of N queries) keeps the list endpoint cheap."""

    query = select(ClassSession).where(ClassSession.tenant_id == tenant_id)
    if date_from is not None:
        query = query.where(ClassSession.starts_at >= date_from)
    if date_to is not None:
        query = query.where(ClassSession.starts_at <= date_to)
    if coach_id is not None:
        query = query.where(ClassSession.coach_id == coach_id)
    if program is not None:
        query = query.where(ClassSession.program == program)
    query = query.order_by(ClassSession.starts_at.asc())

    sessions = list((await db.execute(query)).scalars().all())
    if not sessions:
        return []

    session_ids = [s.id for s in sessions]
    counts_query = (
        select(Booking.class_session_id, Booking.status, func.count())
        .where(Booking.class_session_id.in_(session_ids))
        .where(Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.WAITLISTED]))
        .group_by(Booking.class_session_id, Booking.status)
    )
    counts: dict[uuid.UUID, dict[BookingStatus, int]] = {}
    for class_session_id, booking_status, count in (await db.execute(counts_query)).all():
        counts.setdefault(class_session_id, {})[booking_status] = count

    # The frontend displays the coach's name on every class card -- resolve
    # it here (one extra query, not N) instead of making the client do its
    # own id-to-name lookup against a separate endpoint.
    coach_ids = {s.coach_id for s in sessions}
    coach_names: dict[uuid.UUID, str] = dict(
        (await db.execute(select(User.id, User.full_name).where(User.id.in_(coach_ids)))).all()
    )

    result = []
    for s in sessions:
        session_counts = counts.get(s.id, {})
        result.append(
            {
                "session": s,
                "coach_name": coach_names.get(s.coach_id, ""),
                "confirmed_count": session_counts.get(BookingStatus.CONFIRMED, 0),
                "waitlist_count": session_counts.get(BookingStatus.WAITLISTED, 0),
            }
        )
    return result


# --------------------------------------------------------------------------
# Recurring templates + generator
# --------------------------------------------------------------------------


async def create_class_template(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: ClassTemplateCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> ClassTemplate:
    template = ClassTemplate(
        tenant_id=tenant_id,
        coach_id=body.coach_id,
        title=body.title,
        program=body.program,
        day_of_week=body.day_of_week,
        start_time=body.start_time,
        duration_minutes=body.duration_minutes,
        slot_mode=body.slot_mode,
        capacity_bags=body.capacity_bags,
        capacity_headcount=body.capacity_headcount,
        cancellation_window_hours=body.cancellation_window_hours,
        valid_from=body.valid_from,
        valid_until=body.valid_until,
    )
    db.add(template)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="CLASS_TEMPLATE_CREATED",
        entity_type="ClassTemplate",
        entity_id=template.id,
    )
    await db.commit()
    return template


async def list_class_templates(
    db: AsyncSession, *, tenant_id: uuid.UUID, active_only: bool = True, program: ProgramTrack | None = None
) -> list[ClassTemplate]:
    query = select(ClassTemplate).where(ClassTemplate.tenant_id == tenant_id)
    if active_only:
        query = query.where(ClassTemplate.is_active.is_(True))
    if program is not None:
        query = query.where(ClassTemplate.program == program)
    query = query.order_by(ClassTemplate.day_of_week.asc(), ClassTemplate.start_time.asc())
    return list((await db.execute(query)).scalars().all())


async def deactivate_class_template(
    db: AsyncSession, *, tenant_id: uuid.UUID, template_id: uuid.UUID, actor_user_id: uuid.UUID
) -> ClassTemplate:
    template = (
        await db.execute(
            select(ClassTemplate).where(
                ClassTemplate.id == template_id, ClassTemplate.tenant_id == tenant_id
            )
        )
    ).scalar_one_or_none()
    if template is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Template not found")

    template.is_active = False
    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        action="CLASS_TEMPLATE_DEACTIVATED",
        entity_type="ClassTemplate",
        entity_id=template.id,
    )
    await db.commit()
    return template


async def generate_sessions_from_templates(
    db: AsyncSession, *, tenant_id: uuid.UUID, weeks_ahead: int, actor_user_id: uuid.UUID
) -> tuple[int, int]:
    """Idempotent: safe to call repeatedly (e.g. from a daily Railway Cron
    hitting the endpoint, or a manual 'generar horario' button) -- a
    session is only created once per (template, starts_at), detected via
    ClassSession.template_id.

    Simplification: `start_time` on the template is combined with each
    calendar date and interpreted in America/Bogota (antes se guardaba como UTC y
    "06:00" quedaba a la 1:00 a.m. de Bogotá)."""

    templates = await list_class_templates(db, tenant_id=tenant_id, active_only=True)
    if not templates:
        return 0, 0

    today = today_bogota()
    horizon = today + timedelta(weeks=weeks_ahead)

    existing_query = select(ClassSession.template_id, ClassSession.starts_at).where(
        ClassSession.tenant_id == tenant_id,
        ClassSession.template_id.isnot(None),
        ClassSession.starts_at >= datetime.combine(today, datetime.min.time(), tzinfo=BOGOTA),
    )
    existing_pairs = {(tid, starts_at) for tid, starts_at in (await db.execute(existing_query)).all()}

    created_count = 0
    skipped_count = 0

    for template in templates:
        window_start = max(today, template.valid_from)
        window_end = horizon if template.valid_until is None else min(horizon, template.valid_until)
        if window_start > window_end:
            continue

        current = window_start
        # Walk forward to the first occurrence of the template's weekday.
        days_ahead = (template.day_of_week - current.weekday()) % 7
        current = current + timedelta(days=days_ahead)

        while current <= window_end:
            starts_at = datetime.combine(current, template.start_time, tzinfo=BOGOTA)
            ends_at = starts_at + timedelta(minutes=template.duration_minutes)

            if (template.id, starts_at) in existing_pairs:
                skipped_count += 1
            else:
                db.add(
                    ClassSession(
                        tenant_id=tenant_id,
                        coach_id=template.coach_id,
                        template_id=template.id,
                        title=template.title,
                        program=template.program,
                        starts_at=starts_at,
                        ends_at=ends_at,
                        slot_mode=template.slot_mode,
                        capacity_bags=template.capacity_bags,
                        capacity_headcount=template.capacity_headcount,
                        cancellation_window_hours=template.cancellation_window_hours,
                    )
                )
                created_count += 1

            current += timedelta(days=7)

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        action="CLASS_SESSIONS_GENERATED",
        entity_type="ClassTemplate",
        after_state={"created_count": created_count, "skipped_existing_count": skipped_count},
    )
    await db.commit()
    return created_count, skipped_count


# --------------------------------------------------------------------------
# Cumplimiento de publicacion de programacion mensual
# --------------------------------------------------------------------------


async def get_schedule_compliance(db: AsyncSession, *, tenant_id: uuid.UUID) -> list[dict]:
    """Regla de negocio del gimnasio: cada programa (BOX, BETS, BOX_KIDS)
    debe tener publicada la programacion del mes siguiente a mas tardar 2
    dias antes de que termine el mes actual, para que los alumnos alcancen
    a reservar antes de que arranque. Esta funcion no bloquea nada por si
    sola -- el frontend usa `is_overdue`/`days_until_deadline` para mostrar
    el aviso urgente al entrenador/dueno; forzar el bloqueo real (ej. no
    dejar operar sin publicar) seria una decision de producto a futuro."""

    today = today_bogota()
    last_day_of_month = calendar.monthrange(today.year, today.month)[1]
    deadline = date(today.year, today.month, last_day_of_month) - timedelta(days=2)

    if today.month == 12:
        next_month_start = date(today.year + 1, 1, 1)
        next_month_end = date(today.year + 1, 1, calendar.monthrange(today.year + 1, 1)[1])
    else:
        next_month_start = date(today.year, today.month + 1, 1)
        next_month_end = date(
            today.year, today.month + 1, calendar.monthrange(today.year, today.month + 1)[1]
        )

    result = []
    for program in ProgramTrack:
        count = (
            await db.execute(
                select(func.count())
                .select_from(ClassSession)
                .where(
                    ClassSession.tenant_id == tenant_id,
                    ClassSession.program == program,
                    ClassSession.starts_at >= datetime.combine(next_month_start, datetime.min.time(), tzinfo=BOGOTA),
                    ClassSession.starts_at <= datetime.combine(next_month_end, datetime.max.time(), tzinfo=BOGOTA),
                )
            )
        ).scalar_one()
        result.append(
            {
                "program": program,
                "next_month_published": count > 0,
                "sessions_published": count,
                "deadline": deadline,
                "days_until_deadline": (deadline - today).days,
                "is_overdue": count == 0 and today > deadline,
            }
        )
    return result
