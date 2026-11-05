import uuid

from pydantic import BaseModel, ConfigDict, Field


class MembershipPlanCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=120)
    price_cents: int = Field(gt=0)
    duration_days: int = Field(gt=0)
    classes_included: int | None = Field(default=None, gt=0, description="Null means unlimited classes.")


class MembershipPlanUpdate(BaseModel):
    """Every field optional -- only what the admin actually changes is sent."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=120)
    price_cents: int | None = Field(default=None, gt=0)
    duration_days: int | None = Field(default=None, gt=0)
    classes_included: int | None = Field(default=None, gt=0)
    is_active: bool | None = None


class MembershipPlanResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    name: str
    price_cents: int
    duration_days: int
    classes_included: int | None
    is_active: bool
