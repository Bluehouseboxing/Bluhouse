"""Notificaciones DERIVADAS del estado actual (no hay tabla): cada llamada calcula lo que requiere atencion
del usuario. Asi nunca quedan avisos viejos que ya no aplican; "leido" lo guarda cada navegador."""

import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.timezone import today_bogota
from app.models.class_session import Booking, ClassSession
from app.models.crm import Lead
from app.models.enums import BookingStatus, LeadStatus, MembershipStatus, PaymentStatus, RiskLevel, UserRole
from app.models.finance import Payment
from app.models.membership import Membership
from app.models.user import StudentProfile, User
from app.services.bookings import active_membership
from app.services.classes import get_schedule_compliance

PROGRAM_LABEL = {"BOX": "Box", "BETS": "BETS", "BOX_KIDS": "Box Kids"}
EXPIRY_WARNING_DAYS = 5
REMINDER_HOURS = 24


def _plural(n: int, one: str, many: str) -> str:
    return f"{n} {one if n == 1 else many}"


async def _admin_items(db: AsyncSession, tenant_id: uuid.UUID, now: datetime) -> list[dict]:
    items: list[dict] = []

    pending, oldest = (
        await db.execute(
            select(func.count(), func.min(Payment.created_at)).where(
                Payment.tenant_id == tenant_id, Payment.status == PaymentStatus.PENDING_REVIEW
            )
        )
    ).one()
    if pending:
        items.append({
            "id": f"vouchers:{pending}", "kind": "PAYMENT", "created_at": oldest,
            "title": f"{_plural(pending, 'comprobante', 'comprobantes')} por revisar",
            "description": "Aprueba o rechaza los pagos pendientes en Finanzas.",
        })

    red, = (
        await db.execute(
            select(func.count())
            .select_from(StudentProfile)
            .join(User, User.id == StudentProfile.user_id)
            .where(StudentProfile.tenant_id == tenant_id, User.is_active.is_(True), StudentProfile.risk_level == RiskLevel.RED)
        )
    ).one()
    if red:
        items.append({
            "id": f"risk:{red}", "kind": "RISK", "created_at": now,
            "title": f"{_plural(red, 'alumno', 'alumnos')} en alerta",
            "description": "Dejaron de venir: contactalos desde Alumnos antes de que abandonen.",
        })

    new_leads, newest = (
        await db.execute(
            select(func.count(), func.max(Lead.created_at)).where(Lead.tenant_id == tenant_id, Lead.status == LeadStatus.NEW)
        )
    ).one()
    if new_leads:
        items.append({
            "id": f"leads:{new_leads}", "kind": "LEAD", "created_at": newest,
            "title": f"{_plural(new_leads, 'lead nuevo', 'leads nuevos')} sin contactar",
            "description": "Respondeles pronto: el primer contacto define si se inscriben.",
        })

    today = today_bogota()
    soon = today + timedelta(days=EXPIRY_WARNING_DAYS)
    expiring, = (
        await db.execute(
            select(func.count(func.distinct(Membership.student_id))).where(
                Membership.tenant_id == tenant_id,
                Membership.status == MembershipStatus.ACTIVE,
                Membership.expires_on >= today,
                Membership.expires_on <= soon,
            )
        )
    ).one()
    if expiring:
        items.append({
            "id": f"expiring:{expiring}", "kind": "MEMBERSHIP", "created_at": now,
            "title": f"{_plural(expiring, 'membresia vence', 'membresias vencen')} en {EXPIRY_WARNING_DAYS} dias",
            "description": "Es el mejor momento para recordarles renovar.",
        })

    for entry in await get_schedule_compliance(db, tenant_id=tenant_id):
        if not entry["next_month_published"] and entry["days_until_deadline"] <= 5:
            overdue = entry["is_overdue"]
            items.append({
                "id": f"schedule:{entry['program'].value}:{entry['deadline']}", "kind": "SCHEDULE", "created_at": now,
                "title": f"Horario de {PROGRAM_LABEL.get(entry['program'].value, entry['program'].value)} del proximo mes sin publicar",
                "description": "El plazo ya vencio." if overdue else f"Quedan {entry['days_until_deadline']} dias para publicarlo.",
            })
    return items


async def _coach_items(db: AsyncSession, tenant_id: uuid.UUID, coach_id: uuid.UUID, now: datetime) -> list[dict]:
    rows = (
        await db.execute(
            select(ClassSession).where(
                ClassSession.tenant_id == tenant_id,
                ClassSession.coach_id == coach_id,
                ClassSession.starts_at >= now,
                ClassSession.starts_at <= now + timedelta(hours=REMINDER_HOURS),
            ).order_by(ClassSession.starts_at)
        )
    ).scalars().all()
    return [
        {
            "id": f"class:{c.id}", "kind": "CLASS_REMINDER", "created_at": now,
            "title": f"Dictas {c.title} en las proximas {REMINDER_HOURS} horas",
            "description": "Revisa la lista de reservas desde Inicio.",
        }
        for c in rows
    ]


async def _student_items(db: AsyncSession, tenant_id: uuid.UUID, student_id: uuid.UUID, now: datetime) -> list[dict]:
    items: list[dict] = []
    today = today_bogota()
    membership = await active_membership(db, tenant_id=tenant_id, student_id=student_id)
    if membership is None:
        latest = (
            await db.execute(
                select(func.max(Membership.expires_on)).where(Membership.tenant_id == tenant_id, Membership.student_id == student_id)
            )
        ).scalar_one()
        if latest is not None:
            items.append({
                "id": f"expired:{latest}", "kind": "MEMBERSHIP", "created_at": now,
                "title": "Tu membresia vencio",
                "description": "Escribenos por WhatsApp para renovar y volver a reservar.",
            })
    else:
        days_left = (membership.expires_on - today).days
        if days_left <= EXPIRY_WARNING_DAYS:
            items.append({
                "id": f"expiring:{membership.expires_on}", "kind": "MEMBERSHIP", "created_at": now,
                "title": "Tu membresia vence hoy" if days_left == 0 else f"Tu membresia vence en {_plural(days_left, 'dia', 'dias')}",
                "description": "Renueva para no perder tus reservas.",
            })

    upcoming = (
        await db.execute(
            select(Booking, ClassSession)
            .join(ClassSession, ClassSession.id == Booking.class_session_id)
            .where(
                Booking.tenant_id == tenant_id,
                Booking.student_id == student_id,
                Booking.status == BookingStatus.CONFIRMED,
                ClassSession.starts_at >= now,
                ClassSession.starts_at <= now + timedelta(hours=REMINDER_HOURS),
            )
            .order_by(ClassSession.starts_at)
        )
    ).all()
    for booking, cls in upcoming:
        items.append({
            "id": f"booking:{booking.id}", "kind": "CLASS_REMINDER", "created_at": now,
            "title": f"Mañana entrenas: {cls.title}" if cls.starts_at - now > timedelta(hours=12) else f"Hoy entrenas: {cls.title}",
            "description": "Si no puedes ir, cancela con tiempo para no perder el credito.",
        })
    return items


async def list_notifications(db: AsyncSession, *, tenant_id: uuid.UUID, user_id: uuid.UUID, role: UserRole) -> list[dict]:
    now = datetime.now(timezone.utc)
    if role == UserRole.SUPERADMIN:
        items = await _admin_items(db, tenant_id, now)
    elif role == UserRole.COACH:
        items = await _coach_items(db, tenant_id, user_id, now)
    elif role == UserRole.STUDENT:
        items = await _student_items(db, tenant_id, user_id, now)
    else:  # PARTNER: sin avisos operativos
        items = []
    return sorted(items, key=lambda i: i["created_at"], reverse=True)
