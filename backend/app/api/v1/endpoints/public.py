"""API pública de solo lectura para el sitio web (Next.js, consumida desde el servidor con ISR).

Sin autenticación y sin datos personales ni ids internos: solo lo que ya es público en la
web del club. Cacheable en el CDN (Cache-Control) y con límite de tasa por IP.
"""

import re
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_tenant
from app.core.rate_limit import client_ip, limiter
from app.core.timezone import BOGOTA
from app.db.session import get_db
from app.models.class_session import Booking, ClassSession
from app.models.crm import Lead
from app.models.enums import BookingStatus, LeadChannel, LeadStatus, ProgramTrack, SlotMode
from app.models.membership import MembershipPlan
from app.models.tenant import Tenant

router = APIRouter()

MAX_WINDOW_DAYS = 60
SPOTS_CAP = 10  # no se expone el aforo exacto: "quedan 10+" basta y evita revelar la ocupación real


class PublicPlan(BaseModel):
    name: str
    price_cop: int
    duration_days: int
    classes_included: int | None  # None = ilimitado


class PublicClass(BaseModel):
    title: str
    program: ProgramTrack
    starts_at: datetime  # con offset -05:00
    ends_at: datetime
    spots_left: int  # acotado a SPOTS_CAP
    available: bool


def _cache(response: Response, seconds: int) -> None:
    response.headers["Cache-Control"] = f"public, s-maxage={seconds}, stale-while-revalidate={seconds * 5}"


@router.get("/plans", response_model=list[PublicPlan])
@limiter.limit("60/minute")
async def public_plans(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> list[PublicPlan]:
    rows = (
        await db.execute(
            select(MembershipPlan)
            .where(MembershipPlan.tenant_id == tenant.id, MembershipPlan.is_active.is_(True))
            .order_by(MembershipPlan.price_cents.asc())
        )
    ).scalars().all()
    _cache(response, 300)
    # price_cents guarda centavos de COP: el sitio muestra pesos.
    return [
        PublicPlan(
            name=p.name,
            price_cop=p.price_cents // 100,
            duration_days=p.duration_days,
            classes_included=p.classes_included,
        )
        for p in rows
    ]


@router.get("/schedule", response_model=list[PublicClass])
@limiter.limit("60/minute")
async def public_schedule(
    request: Request,
    response: Response,
    days: int = Query(default=14, ge=1, le=MAX_WINDOW_DAYS),
    program: ProgramTrack | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> list[PublicClass]:
    now = datetime.now(timezone.utc)
    until = now + timedelta(days=days)

    confirmed = (
        select(Booking.class_session_id.label("sid"), func.count().label("n"))
        .where(Booking.tenant_id == tenant.id, Booking.status == BookingStatus.CONFIRMED)
        .group_by(Booking.class_session_id)
        .subquery()
    )
    query = (
        select(ClassSession, func.coalesce(confirmed.c.n, 0))
        .outerjoin(confirmed, confirmed.c.sid == ClassSession.id)
        .where(ClassSession.tenant_id == tenant.id, ClassSession.starts_at >= now, ClassSession.starts_at < until)
        .order_by(ClassSession.starts_at.asc())
    )
    if program is not None:
        query = query.where(ClassSession.program == program)

    out: list[PublicClass] = []
    for session, taken in (await db.execute(query)).all():
        if session.slot_mode == SlotMode.BAGS_ONLY:
            capacity = session.capacity_bags or 0
        elif session.slot_mode == SlotMode.HEADCOUNT:
            capacity = session.capacity_headcount or 0
        else:
            capacity = (session.capacity_bags or 0) + (session.capacity_headcount or 0)
        left = max(capacity - int(taken), 0)
        out.append(
            PublicClass(
                title=session.title,
                program=session.program,
                starts_at=session.starts_at.astimezone(BOGOTA),
                ends_at=session.ends_at.astimezone(BOGOTA),
                spots_left=min(left, SPOTS_CAP),
                available=left > 0,
            )
        )
    _cache(response, 30)
    return out


# --------------------------------------------------------------------------
# Formulario "Agenda tu clase": el sitio crea un lead en el CRM
# --------------------------------------------------------------------------

INTERESTS = {"BOX": "Boxeo", "BETS": "BETS", "KIDS": "Kids", "UNSURE": "No sabe aún"}
DEDUPE_DAYS = 30


def normalize_co_phone(raw: str) -> str | None:
    """Celular colombiano -> E.164 (+573001234567). Acepta '300 123 4567', '+57 300...' y '57300...'. None si no es válido."""
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 10 and digits.startswith("3"):
        return f"+57{digits}"
    if len(digits) == 12 and digits.startswith("573"):
        return f"+{digits}"
    return None


class LeadForm(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(max_length=30)
    interest: str = "UNSURE"
    # Ley 1581 de 2012: el tratamiento de datos requiere autorización previa, expresa e informada.
    consent: bool
    # Señuelo anti-bots: un humano no ve este campo; si llega con contenido se descarta en silencio.
    website: str = Field(default="", max_length=200)
    # "¿Cómo supiste de nosotros?" (Google, Instagram, referido...): se guarda en las notas del lead.
    source: str = Field(default="", max_length=60)

    @field_validator("name")
    @classmethod
    def _clean_name(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 2 or re.search(r"[<>@/\\]|https?:", v):
            raise ValueError("invalid name")
        return v

    @field_validator("interest")
    @classmethod
    def _known_interest(cls, v: str) -> str:
        return v if v in INTERESTS else "UNSURE"


class LeadReceived(BaseModel):
    status: str = "received"


# El tope por visitante lo aplica el puente de la web (la API solo ve la IP de Vercel); aqui es una red de seguridad global.
@router.post("/leads", response_model=LeadReceived)
@limiter.limit("60/hour")
async def public_lead(
    request: Request,
    body: LeadForm,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> LeadReceived:
    from fastapi import HTTPException

    if not body.consent:
        raise HTTPException(status_code=422, detail="Consent is required")
    if body.website:  # bot: se responde igual que a un humano para no darle pistas
        return LeadReceived()
    phone = normalize_co_phone(body.phone)
    if phone is None:
        raise HTTPException(status_code=422, detail="Invalid phone")

    recent = (
        await db.execute(
            select(Lead.id).where(
                Lead.tenant_id == tenant.id,
                Lead.phone_e164 == phone,
                Lead.created_at >= datetime.now(timezone.utc) - timedelta(days=DEDUPE_DAYS),
            )
        )
    ).first()
    if recent is None:  # mismo número en 30 días: no se duplica (ni se revela que ya existía)
        db.add(
            Lead(
                tenant_id=tenant.id,
                full_name=body.name,
                phone_e164=phone,
                channel=LeadChannel.WEB_FORM,
                status=LeadStatus.NEW,
                notes=f"Interés: {INTERESTS[body.interest]}. "
                + (f"Cómo supo del club: {' '.join(body.source.split())}. " if body.source.strip() else "")
                + f"Autorizó el tratamiento de datos en el sitio web el {datetime.now(BOGOTA):%Y-%m-%d %H:%M} (hora de Bogotá).",
            )
        )
        await db.commit()
    return LeadReceived()
