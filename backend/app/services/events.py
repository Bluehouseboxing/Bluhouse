import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.security import verify_qr_payload
from app.models.event import Event, EventTicket, EventTicketType
from app.models.enums import TicketStatus
from app.services.audit import write_audit_log


async def create_event(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    name: str,
    venue: str | None,
    starts_at: datetime,
) -> Event:
    event = Event(tenant_id=tenant_id, name=name, venue=venue, starts_at=starts_at)
    db.add(event)
    await db.flush()
    await db.commit()
    return event


async def add_ticket_type(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    event_id: uuid.UUID,
    name: str,
    price_cents: int,
    total_quantity: int,
) -> EventTicketType:
    event = (
        await db.execute(select(Event).where(Event.id == event_id, Event.tenant_id == tenant_id))
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

    ticket_type = EventTicketType(
        tenant_id=tenant_id,
        event_id=event_id,
        name=name,
        price_cents=price_cents,
        total_quantity=total_quantity,
    )
    db.add(ticket_type)
    await db.flush()
    await db.commit()
    return ticket_type


async def list_events(db: AsyncSession, *, tenant_id: uuid.UUID) -> list[dict]:
    """Returns each event with its ticket types AND their live sold counts
    embedded -- the frontend's taquilla cards need a sold/capacity bar per
    tier, and without this nested here the client would need a second
    endpoint (which doesn't exist) just to render a ticket price list."""

    events = list(
        (
            await db.execute(
                select(Event).where(Event.tenant_id == tenant_id).order_by(Event.starts_at.asc())
            )
        ).scalars()
    )
    if not events:
        return []

    event_ids = [e.id for e in events]
    ticket_types = list(
        (
            await db.execute(
                select(EventTicketType)
                .where(EventTicketType.event_id.in_(event_ids))
                .order_by(EventTicketType.price_cents.asc())
            )
        ).scalars()
    )

    sold_counts: dict[uuid.UUID, int] = {}
    if ticket_types:
        type_ids = [t.id for t in ticket_types]
        sold_query = (
            select(EventTicket.ticket_type_id, func.count())
            .where(EventTicket.ticket_type_id.in_(type_ids), EventTicket.status != TicketStatus.VOID)
            .group_by(EventTicket.ticket_type_id)
        )
        sold_counts = dict((await db.execute(sold_query)).all())

    types_by_event: dict[uuid.UUID, list[dict]] = {}
    for t in ticket_types:
        types_by_event.setdefault(t.event_id, []).append(
            {
                "id": t.id,
                "name": t.name,
                "price_cents": t.price_cents,
                "total_quantity": t.total_quantity,
                "sold": sold_counts.get(t.id, 0),
            }
        )

    return [{"event": e, "ticket_types": types_by_event.get(e.id, [])} for e in events]


async def buy_ticket_paid(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    ticket_type_id: uuid.UUID,
    buyer_phone_e164: str,
    buyer_full_name: str,
    buyer_user_id: uuid.UUID | None = None,
    actor_ip: str | None = None,
) -> EventTicket:
    """Sells one ticket and marks it PAID immediately. This assumes payment
    has already been confirmed out-of-band (cash at the counter, a manual
    transfer review, etc.) -- the real Payment-record integration is a
    separate module. Locks the EventTicketType row with `SELECT ... FOR
    UPDATE` and recounts non-VOID tickets inside that lock, same pattern as
    `reserve_class` in bookings.py, so two simultaneous buyers can never
    both get the last seat."""

    ticket_type = (
        await db.execute(
            select(EventTicketType)
            .where(EventTicketType.id == ticket_type_id, EventTicketType.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if ticket_type is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket type not found")

    sold_count = (
        await db.execute(
            select(func.count())
            .select_from(EventTicket)
            .where(
                EventTicket.ticket_type_id == ticket_type_id,
                EventTicket.status != TicketStatus.VOID,
            )
        )
    ).scalar_one()

    if sold_count >= ticket_type.total_quantity:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Sold out")

    ticket = EventTicket(
        tenant_id=tenant_id,
        ticket_type_id=ticket_type_id,
        buyer_user_id=buyer_user_id,
        buyer_phone_e164=buyer_phone_e164,
        buyer_full_name=buyer_full_name,
        status=TicketStatus.PAID,
    )
    db.add(ticket)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=buyer_user_id,
        actor_ip=actor_ip,
        action="TICKET_SOLD",
        entity_type="EventTicket",
        entity_id=ticket.id,
        after_state={"ticket_type_id": str(ticket_type_id), "status": ticket.status.value},
    )
    await db.commit()
    return ticket


@dataclass(frozen=True)
class ScanResult:
    buyer_full_name: str
    ticket_type_name: str
    scanned_at: datetime


async def scan_ticket(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    qr_payload: str,
    scanned_by_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> ScanResult:
    """The door-scanner endpoint. Signature verification happens before any
    database access -- a forged or edited QR never even reaches Postgres.
    The state transition itself is a single atomic UPDATE...RETURNING with
    no prior SELECT, so there is no read-then-write gap for two scanners
    (or one scanner double-firing) to race on the same ticket. Only after
    that UPDATE affects zero rows do we SELECT read-only to figure out
    *why*, since at that point there's no race left that matters."""

    token = verify_qr_payload(qr_payload)
    if token is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="QR inválido o falsificado")

    now = datetime.now(timezone.utc)
    result = await db.execute(
        update(EventTicket)
        .where(
            EventTicket.qr_token == token,
            EventTicket.tenant_id == tenant_id,
            EventTicket.status == TicketStatus.PAID,
        )
        .values(status=TicketStatus.SCANNED, scanned_at=now, scanned_by_user_id=scanned_by_user_id)
        .returning(EventTicket.id, EventTicket.ticket_type_id, EventTicket.buyer_full_name)
    )
    row = result.first()

    if row is None:
        ticket = (
            await db.execute(
                select(EventTicket).where(EventTicket.qr_token == token, EventTicket.tenant_id == tenant_id)
            )
        ).scalar_one_or_none()
        await db.rollback()

        if ticket is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Boleta no encontrada")
        if ticket.status == TicketStatus.SCANNED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Boleta ya escaneada el {ticket.scanned_at.isoformat()}",
            )
        if ticket.status == TicketStatus.VOID:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Boleta anulada")
        raise HTTPException(status_code=status.HTTP_402_PAYMENT_REQUIRED, detail="Boleta no pagada")

    ticket_id, ticket_type_id, buyer_full_name = row

    ticket_type = (
        await db.execute(select(EventTicketType).where(EventTicketType.id == ticket_type_id))
    ).scalar_one()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=scanned_by_user_id,
        actor_ip=actor_ip,
        action="TICKET_SCANNED",
        entity_type="EventTicket",
        entity_id=ticket_id,
        after_state={"scanned_at": now.isoformat()},
    )
    await db.commit()

    return ScanResult(buyer_full_name=buyer_full_name, ticket_type_name=ticket_type.name, scanned_at=now)


async def get_ticket_for_image(db: AsyncSession, *, tenant_id: uuid.UUID, ticket_id: uuid.UUID) -> EventTicket:
    # Eager-load ticket_type -> event so the image renderer (and the route
    # that reads ticket.ticket_type.event.name) never trips the async
    # driver's "lazy load in an async context" error.
    ticket = (
        await db.execute(
            select(EventTicket)
            .where(EventTicket.id == ticket_id, EventTicket.tenant_id == tenant_id)
            .options(selectinload(EventTicket.ticket_type).selectinload(EventTicketType.event))
        )
    ).scalar_one_or_none()
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found")
    return ticket
