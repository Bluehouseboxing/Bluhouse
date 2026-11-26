import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import PaymentMethod, PaymentSource, PaymentStatus

# --------------------------------------------------------------------------
# Payments
# --------------------------------------------------------------------------


class PaymentCreate(BaseModel):
    """Fields accepted from the client when uploading a payment proof.

    Deliberately has NO `status` and NO `approved_by` field -- those are
    controlled exclusively by the service layer (PENDING_REVIEW on create,
    then the approve/reject endpoints), never by client input."""

    model_config = ConfigDict(extra="forbid")

    source: PaymentSource
    method: PaymentMethod
    amount_cents: int = Field(gt=0)
    payer_user_id: uuid.UUID | None = None
    membership_plan_id: uuid.UUID | None = None
    notes: str | None = None

    @model_validator(mode="after")
    def _membership_payment_needs_plan_and_payer(self) -> "PaymentCreate":
        if self.source == PaymentSource.MEMBERSHIP:
            if self.membership_plan_id is None or self.payer_user_id is None:
                raise ValueError(
                    "membership_plan_id and payer_user_id are required when source=MEMBERSHIP"
                )
        return self


class PaymentResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    source: PaymentSource
    method: PaymentMethod
    status: PaymentStatus
    amount_cents: int
    payer_user_id: uuid.UUID | None
    membership_plan_id: uuid.UUID | None
    proof_file_key: str | None
    approved_by_user_id: uuid.UUID | None
    approved_at: datetime | None
    notes: str | None
    created_at: datetime


class PaymentApproveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    notes: str | None = None


class PaymentRejectRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    notes: str | None = None


# --------------------------------------------------------------------------
# Expenses
# --------------------------------------------------------------------------


class ExpenseCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: str = Field(max_length=255)
    amount_cents: int = Field(gt=0)
    incurred_on: date


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    description: str
    amount_cents: int
    incurred_on: date
    created_by_user_id: uuid.UUID
    created_at: datetime


# --------------------------------------------------------------------------
# Payroll / monthly closing
# --------------------------------------------------------------------------


class PayrollEntryResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    coach_id: uuid.UUID
    classes_taught: int
    students_attended_total: int
    amount_cents: int


class PartnerDistributionResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    partner_id: uuid.UUID
    equity_percentage_snapshot: int
    amount_cents: int


class MonthlyClosingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    period_start: date
    period_end: date


class MonthlyClosingResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", from_attributes=True)

    id: uuid.UUID
    period_start: date
    period_end: date
    gross_income_cents: int
    fixed_expenses_cents: int
    payroll_total_cents: int
    net_profit_cents: int
    closed_by_user_id: uuid.UUID
    payroll_entries: list[PayrollEntryResponse]
    partner_distributions: list[PartnerDistributionResponse]


# --------------------------------------------------------------------------
# Live summary (Finanzas dashboard)
# --------------------------------------------------------------------------


class PayrollLineResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    role: str
    amount: int


class PendingVoucherResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    student_name: str
    concept: str
    amount: int
    submitted_at: str
    # Para que el admin compare lo pagado con el precio del plan antes de aprobar (descuentos son decision suya).
    plan_name: str | None = None
    expected_amount: int | None = None
    has_proof: bool = False


class PartnerShareResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    percentage: float
    amount: int


class FinanceSummaryResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    monthly_revenue: int
    monthly_expenses: int
    payroll_total: int
    net_profit: int
    revenue_by_day: list[int]
    payroll: list[PayrollLineResponse]
    pending_vouchers: list[PendingVoucherResponse]
    partners: list[PartnerShareResponse]
