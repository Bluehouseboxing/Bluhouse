import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import BigInteger, Date, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import PaymentMethod, PaymentSource, PaymentStatus


class Payment(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Comprobante de Nequi/transferencia o pago en efectivo. proof_file_key
    points at an R2 object, never at a path we trust blindly -- the upload
    endpoint renames to a random UUID and validates magic bytes before this
    row is created."""

    __tablename__ = "payments"

    source: Mapped[PaymentSource] = mapped_column(nullable=False, index=True)
    method: Mapped[PaymentMethod] = mapped_column(nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(default=PaymentStatus.PENDING_REVIEW, index=True)

    amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)

    payer_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    membership_plan_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("membership_plans.id"),
        nullable=True,
        comment="Set when source=MEMBERSHIP: which plan this payment is "
        "for, so approving it has an unambiguous Membership to create or "
        "extend (Membership.payment_id alone can't be resolved from this "
        "side of the relationship).",
    )
    proof_file_key: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    # SHA-256 de los píxeles decodificados del comprobante (no del archivo: cambiar metadatos no lo evade).
    proof_sha256: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    idempotency_key: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    created_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )

    approved_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class Expense(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "expenses"

    description: Mapped[str] = mapped_column(String(255), nullable=False)
    amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    incurred_on: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    created_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id")
    )


class PayrollEntry(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """One row per coach per monthly closing, computed from
    CoachProfile rates against classes taught / students attended in the
    period."""

    __tablename__ = "payroll_entries"
    __table_args__ = (
        UniqueConstraint("monthly_closing_id", "coach_id", name="uq_payroll_closing_coach"),
    )

    monthly_closing_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("monthly_closings.id", ondelete="CASCADE")
    )
    coach_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))

    classes_taught: Mapped[int] = mapped_column(Integer, default=0)
    students_attended_total: Mapped[int] = mapped_column(Integer, default=0)
    amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)


class PartnerDistribution(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """One row per partner per monthly closing: their equity_percentage at
    PartnerProfile.equity_percentage applied to that period's net profit."""

    __tablename__ = "partner_distributions"
    __table_args__ = (
        UniqueConstraint("monthly_closing_id", "partner_id", name="uq_dist_closing_partner"),
    )

    monthly_closing_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("monthly_closings.id", ondelete="CASCADE")
    )
    partner_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"))

    equity_percentage_snapshot: Mapped[int] = mapped_column(Integer, nullable=False)
    amount_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)


class MonthlyClosing(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Gross income - fixed operating expenses - coach payroll = net
    profit, split across partners. Created once per period and then
    immutable; corrections happen via a new adjusting Expense/Payment in a
    later period, never by editing a closed row."""

    __tablename__ = "monthly_closings"
    __table_args__ = (
        UniqueConstraint("tenant_id", "period_start", name="uq_closing_tenant_period"),
    )

    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)

    gross_income_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    fixed_expenses_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    payroll_total_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)
    net_profit_cents: Mapped[int] = mapped_column(BigInteger, nullable=False)

    closed_by_user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id")
    )

    payroll_entries: Mapped[list["PayrollEntry"]] = relationship()
    partner_distributions: Mapped[list["PartnerDistribution"]] = relationship()
