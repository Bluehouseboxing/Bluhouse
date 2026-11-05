import uuid

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_tenant
from app.core.security import CurrentUser, UserRole, get_current_user, require_roles
from app.db.session import get_db
from app.models.tenant import Tenant
from app.schemas.events import (
    BuyTicketRequest,
    EventCreate,
    EventResponse,
    TicketTierResponse,
    EventTicketResponse,
    ScanTicketRequest,
    ScanTicketResponse,
    TicketTypeCreate,
    TicketTypeResponse,
)
from app.services.events import (
    add_ticket_type,
    buy_ticket_paid,
    create_event,
    get_ticket_for_image,
    list_events,
    scan_ticket,
)
from app.services.ticket_image import render_ticket_image

router = APIRouter()


@router.post("", response_model=EventResponse)
async def create_event_route(
    body: EventCreate,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> EventResponse:
    event = await create_event(db, tenant_id=tenant.id, name=body.name, venue=body.venue, starts_at=body.starts_at)
    # Built explicitly (not `EventResponse.model_validate(event)`): the ORM
    # `Event.ticket_types` is a lazy async relationship with the SAME name
    # as the response field -- letting pydantic pull it via from_attributes
    # triggers a MissingGreenlet error (lazy-load outside an await). A
    # brand new event never has any yet, so this is always [].
    return EventResponse(id=event.id, name=event.name, venue=event.venue, starts_at=event.starts_at, ticket_types=[])


@router.get("", response_model=list[EventResponse])
async def list_events_route(
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    # Lectura abierta a cualquier rol autenticado -- un alumno o entrenador
    # debe poder ver que eventos hay y cuantas boletas quedan, aunque solo
    # el dueno pueda crear eventos/tipos de boleta (eso sigue SUPERADMIN-only
    # en las otras rutas de este router).
    current_user: CurrentUser = Depends(
        require_roles(UserRole.SUPERADMIN, UserRole.COACH, UserRole.STUDENT)
    ),
) -> list[EventResponse]:
    rows = await list_events(db, tenant_id=tenant.id)
    return [
        # Built explicitly for the same reason as create_event_route above --
        # `row["event"].ticket_types` is the ORM lazy relationship, not the
        # list of dicts `list_events` already computed; model_validate would
        # try to lazy-load it and crash outside an await.
        EventResponse(
            id=row["event"].id,
            name=row["event"].name,
            venue=row["event"].venue,
            starts_at=row["event"].starts_at,
            ticket_types=[TicketTierResponse.model_validate(t) for t in row["ticket_types"]],
        )
        for row in rows
    ]


@router.post("/{event_id}/ticket-types", response_model=TicketTypeResponse)
async def add_ticket_type_route(
    event_id: uuid.UUID,
    body: TicketTypeCreate,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> TicketTypeResponse:
    ticket_type = await add_ticket_type(
        db,
        tenant_id=tenant.id,
        event_id=event_id,
        name=body.name,
        price_cents=body.price_cents,
        total_quantity=body.total_quantity,
    )
    return TicketTypeResponse.model_validate(ticket_type)


@router.post("/ticket-types/{ticket_type_id}/buy", response_model=EventTicketResponse)
async def buy_ticket_route(
    request: Request,
    ticket_type_id: uuid.UUID,
    body: BuyTicketRequest,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> EventTicketResponse:
    # body.buyer_user_id is informational only (e.g. "this buyer is also
    # student X") -- it is stored as-is but never used to authorize this
    # request; the box-office staff member making the sale is current_user.
    ticket = await buy_ticket_paid(
        db,
        tenant_id=tenant.id,
        ticket_type_id=ticket_type_id,
        buyer_phone_e164=body.buyer_phone_e164,
        buyer_full_name=body.buyer_full_name,
        buyer_user_id=body.buyer_user_id,
        actor_ip=request.client.host if request.client else None,
    )
    return EventTicketResponse.model_validate(ticket)


@router.get("/tickets/{ticket_id}/image")
async def get_ticket_image_route(
    ticket_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    current_user: CurrentUser = Depends(get_current_user),
) -> StreamingResponse:
    ticket = await get_ticket_for_image(db, tenant_id=tenant.id, ticket_id=ticket_id)

    # Anti-IDOR: a non-privileged caller may only fetch their own ticket's
    # image -- ticket_id is a non-guessable UUID, but we still gate on
    # buyer_user_id == current_user.id rather than trusting the URL alone.
    is_owner = ticket.buyer_user_id is not None and ticket.buyer_user_id == current_user.id
    if current_user.role not in (UserRole.SUPERADMIN, UserRole.COACH) and not is_owner:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your ticket")

    png_bytes = render_ticket_image(
        ticket,
        event_name=ticket.ticket_type.event.name,
        ticket_type_name=ticket.ticket_type.name,
    )
    return StreamingResponse(iter([png_bytes]), media_type="image/png")


@router.post("/tickets/scan", response_model=ScanTicketResponse)
async def scan_ticket_route(
    request: Request,
    body: ScanTicketRequest,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.COACH)),
) -> ScanTicketResponse:
    result = await scan_ticket(
        db,
        tenant_id=tenant.id,
        qr_payload=body.qr_payload,
        scanned_by_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return ScanTicketResponse(
        buyer_full_name=result.buyer_full_name,
        ticket_type_name=result.ticket_type_name,
        scanned_at=result.scanned_at,
    )
