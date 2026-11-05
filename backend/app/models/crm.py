import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import LeadChannel, LeadStatus


class Lead(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "leads"

    full_name: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    phone_e164: Mapped[str] = mapped_column(String(20), nullable=False, index=True)

    channel: Mapped[LeadChannel] = mapped_column(default=LeadChannel.MANUAL)
    status: Mapped[LeadStatus] = mapped_column(default=LeadStatus.NEW, index=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    converted_student_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )

    quotes: Mapped[list["Quote"]] = relationship(back_populates="lead")


class Quote(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "quotes"

    lead_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("leads.id", ondelete="CASCADE"), index=True
    )
    lead: Mapped["Lead"] = relationship(back_populates="quotes")

    plan_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("membership_plans.id")
    )
    final_price_cents: Mapped[int] = mapped_column(Integer, nullable=False)

    sent_via_whatsapp_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
