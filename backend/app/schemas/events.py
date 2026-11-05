import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class EventCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    venue: str | None = None
    starts_at: datetime


class TicketTypeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    price_cents: int
    total_quantity: int


class TicketTierResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    name: str
    price_cents: int
    total_quantity: int
    sold: int = 0


class EventResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    name: str
    venue: str | None
    starts_at: datetime
    ticket_types: list[TicketTierResponse] = []


class TicketTypeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    event_id: uuid.UUID
    name: str
    price_cents: int
    total_quantity: int


class BuyTicketRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    ticket_type_id: uuid.UUID
    buyer_phone_e164: str
    buyer_full_name: str
    # Purely informational -- never used to authorize anything. Who the
    # buyer "is" for IDOR purposes is decided by get_current_user, not by
    # a field a client can put whatever it wants into.
    buyer_user_id: uuid.UUID | None = None


class EventTicketResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    ticket_type_id: uuid.UUID
    buyer_user_id: uuid.UUID | None
    buyer_phone_e164: str
    buyer_full_name: str
    status: str


class ScanTicketRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    qr_payload: str


class ScanTicketResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    buyer_full_name: str
    ticket_type_name: str
    scanned_at: datetime
