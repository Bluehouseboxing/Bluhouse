import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import LeadChannel, LeadStatus


class LeadCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, max_length=150)
    phone_e164: str = Field(pattern=r"^\+[1-9]\d{6,14}$")
    channel: LeadChannel = LeadChannel.MANUAL
    notes: str | None = None


class LeadStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: LeadStatus


class LeadResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    full_name: str | None
    phone_e164: str
    channel: LeadChannel
    status: LeadStatus
    notes: str | None
    converted_student_id: uuid.UUID | None
    updated_at: datetime


class QuoteCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lead_id: uuid.UUID
    plan_id: uuid.UUID
    final_price_cents: int = Field(gt=0)


class QuoteResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    lead_id: uuid.UUID
    plan_id: uuid.UUID
    final_price_cents: int
