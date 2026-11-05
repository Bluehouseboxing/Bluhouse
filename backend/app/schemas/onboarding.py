import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field, field_validator


class OnboardingRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=150)
    phone_e164: str = Field(pattern=r"^\+[1-9]\d{6,14}$")
    email: str | None = Field(default=None, max_length=255)

    document_type: str = Field(min_length=1, max_length=20)
    document_number: str = Field(min_length=1, max_length=30)
    birth_date: date | None = None

    medical_conditions: str | None = None
    injuries: str | None = None

    emergency_contact_name: str = Field(min_length=2, max_length=150)
    emergency_contact_phone: str = Field(pattern=r"^\+[1-9]\d{6,14}$")

    password: str = Field(min_length=8, max_length=128)

    waiver_accepted: bool
    activate_whatsapp: bool = False
    interested_plan_id: uuid.UUID | None = Field(
        default=None,
        description="Package/plan the prospect picked on the public signup form -- "
        "recorded as a Quote on their Lead for staff to follow up and charge; "
        "it does NOT create an active Membership by itself (no payment yet).",
    )

    @field_validator("waiver_accepted")
    @classmethod
    def waiver_must_be_accepted(cls, value: bool) -> bool:
        # A 422 here, not a 400 inside the service, keeps "didn't sign" a
        # pure validation failure -- no DB hit for a request that was never
        # going to create a student.
        if not value:
            raise ValueError("waiver_accepted must be true to register")
        return value


class OnboardingResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    role: str
    full_name: str
