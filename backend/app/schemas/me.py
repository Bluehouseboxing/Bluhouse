import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class MyBooking(BaseModel):
    """Misma forma que DemoBooking del ERP."""

    model_config = ConfigDict(extra="forbid")

    id: str
    class_id: str
    class_name: str
    starts_at: datetime
    status: str
    coach_name: str = ""
    # False si cancelar ahora quema el credito (dentro de la ventana de cancelacion de la clase).
    cancel_refunds_credit: bool = True
    cancellation_window_hours: int = 0


class StudentMe(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str
    classes_remaining: int
    unlimited: bool
    plan_name: str | None
    membership_expires_on: date | None
    membership_active: bool
    last_attendance_on: date | None
    risk: str
    enrolled_programs: list[str]
    attended_last_30_days: int
    streak_weeks: int


class RosterEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    booking_id: uuid.UUID
    student_id: uuid.UUID
    student_name: str
    status: str
    waitlist_position: int | None
    checked_in_at: datetime | None


class CoachAtRisk(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    full_name: str
    phone_e164: str
    risk: str
    last_attendance_on: date | None


class CoachMe(BaseModel):
    model_config = ConfigDict(extra="forbid")

    classes_this_month: int
    students_this_month: int
    payroll_estimate_cents: int
    students_at_risk: list[CoachAtRisk]


class MyPayment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    status: str
    method: str
    amount_cents: int
    plan_name: str | None
    created_at: datetime
    approved_at: datetime | None
    # Solo si fue rechazado: el motivo que dejo el administrador (la nota del alumno no se devuelve ahi).
    rejection_note: str | None = None
