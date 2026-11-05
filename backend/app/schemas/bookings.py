import uuid

from pydantic import BaseModel, ConfigDict


class ReserveClassRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    class_session_id: uuid.UUID


class BookingResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    class_session_id: uuid.UUID
    status: str
    waitlist_position: int | None
