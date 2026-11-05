from pydantic import BaseModel, ConfigDict


class StudentResponse(BaseModel):
    """Field names match DemoStudent on the frontend exactly."""

    model_config = ConfigDict(extra="forbid")

    id: str
    full_name: str
    phone_e164: str
    risk: str
    classes_remaining: int
    membership_expires_at: str
    last_attendance_at: str
    enrolled_programs: list[str]
