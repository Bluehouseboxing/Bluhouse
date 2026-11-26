"""API pública de solo lectura para el sitio web (Next.js, consumida desde el servidor con ISR).

Sin autenticación y sin datos personales ni ids internos: solo lo que ya es público en la
web del club. Cacheable en el CDN (Cache-Control) y con límite de tasa por IP.
"""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query, Request, Response
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_tenant
from app.core.rate_limit import limiter
from app.core.timezone import BOGOTA
from app.db.session import get_db
from app.models.class_session import Booking, ClassSession
from app.models.enums import BookingStatus, ProgramTrack, SlotMode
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
