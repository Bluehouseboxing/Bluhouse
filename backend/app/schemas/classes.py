import uuid
from datetime import date, datetime, time

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import ProgramTrack, SlotMode


def _validate_capacity(slot_mode: SlotMode, capacity_bags: int | None, capacity_headcount: int | None) -> None:
    if slot_mode in (SlotMode.BAGS_ONLY, SlotMode.HYBRID) and not capacity_bags:
        raise ValueError("capacity_bags is required for BAGS_ONLY/HYBRID")
    if slot_mode in (SlotMode.HEADCOUNT, SlotMode.HYBRID) and not capacity_headcount:
        raise ValueError("capacity_headcount is required for HEADCOUNT/HYBRID")


class ClassSessionCreate(BaseModel):
    """A one-off class, created directly (not from a recurring template)."""

    model_config = ConfigDict(extra="forbid")

    coach_id: uuid.UUID
    title: str = Field(max_length=120)
    program: ProgramTrack = ProgramTrack.BOX
    starts_at: datetime
    ends_at: datetime
    slot_mode: SlotMode
    capacity_bags: int | None = Field(default=None, gt=0)
    capacity_headcount: int | None = Field(default=None, gt=0)
    cancellation_window_hours: int = Field(default=3, ge=0)

    @model_validator(mode="after")
    def _check_capacity(self) -> "ClassSessionCreate":
        _validate_capacity(self.slot_mode, self.capacity_bags, self.capacity_headcount)
        if self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        return self


class ClassSessionResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    coach_id: uuid.UUID
    coach_name: str = ""
    template_id: uuid.UUID | None
    title: str
    program: ProgramTrack
    starts_at: datetime
    ends_at: datetime
    slot_mode: SlotMode
    capacity_bags: int | None
    capacity_headcount: int | None
    cancellation_window_hours: int
    confirmed_count: int = 0
    waitlist_count: int = 0


class ClassTemplateCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    coach_id: uuid.UUID
    title: str = Field(max_length=120)
    program: ProgramTrack = ProgramTrack.BOX
    day_of_week: int = Field(ge=0, le=6, description="0=Monday ... 6=Sunday")
    start_time: time
    duration_minutes: int = Field(default=60, gt=0, le=240)
    slot_mode: SlotMode
    capacity_bags: int | None = Field(default=None, gt=0)
    capacity_headcount: int | None = Field(default=None, gt=0)
    cancellation_window_hours: int = Field(default=3, ge=0)
    valid_from: date
    valid_until: date | None = None

    @model_validator(mode="after")
    def _check_capacity(self) -> "ClassTemplateCreate":
        _validate_capacity(self.slot_mode, self.capacity_bags, self.capacity_headcount)
        if self.valid_until is not None and self.valid_until < self.valid_from:
            raise ValueError("valid_until must be on or after valid_from")
        return self


class ClassTemplateResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    coach_id: uuid.UUID
    title: str
    program: ProgramTrack
    day_of_week: int
    start_time: time
    duration_minutes: int
    slot_mode: SlotMode
    capacity_bags: int | None
    capacity_headcount: int | None
    cancellation_window_hours: int
    valid_from: date
    valid_until: date | None
    is_active: bool


class GenerateSessionsRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    weeks_ahead: int = Field(default=4, ge=1, le=12)


class GenerateSessionsResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    created_count: int
    skipped_existing_count: int


class ScheduleComplianceEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    program: ProgramTrack
    next_month_published: bool
    sessions_published: int
    deadline: date
    days_until_deadline: int
    is_overdue: bool
