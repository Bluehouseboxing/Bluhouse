import uuid
from datetime import date
from typing import Optional

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import MembershipStatus


class MembershipPlan(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Catalog entry, e.g. 'Tiquetera 12 clases' or 'Mensualidad ilimitada'."""

    __tablename__ = "membership_plans"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    price_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    duration_days: Mapped[int] = mapped_column(Integer, nullable=False)
    classes_included: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True, comment="Null means unlimited classes."
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Membership(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """A student's purchase of a plan for a given period."""

    __tablename__ = "memberships"

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    plan_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("membership_plans.id")
    )
    plan: Mapped["MembershipPlan"] = relationship()

    starts_on: Mapped[date] = mapped_column(Date, nullable=False)
    expires_on: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    status: Mapped[MembershipStatus] = mapped_column(
        default=MembershipStatus.ACTIVE, index=True
    )

    payment_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("payments.id"), nullable=True
    )
