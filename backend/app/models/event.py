import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import TicketStatus


class Event(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "events"

    name: Mapped[str] = mapped_column(String(150), nullable=False)
    venue: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)

    ticket_types: Mapped[list["EventTicketType"]] = relationship(
        back_populates="event", cascade="all, delete-orphan"
    )


class EventTicketType(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """E.g. General, Ringside VIP, Peleador."""

    __tablename__ = "event_ticket_types"

    event_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), index=True
    )
    event: Mapped["Event"] = relationship(back_populates="ticket_types")

    name: Mapped[str] = mapped_column(String(80), nullable=False)
    price_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    total_quantity: Mapped[int] = mapped_column(Integer, nullable=False)


class EventTicket(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """qr_token is a random UUID, never a sequential id. The door scanner
    validates it alongside an HMAC-SHA256 signature (see core/security.py)
    before touching the database, so a tampered or guessed token fails
    before any row is read."""

    __tablename__ = "event_tickets"

    ticket_type_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("event_ticket_types.id"), index=True
    )
    ticket_type: Mapped["EventTicketType"] = relationship()

    buyer_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    buyer_phone_e164: Mapped[str] = mapped_column(String(20), nullable=False)
    buyer_full_name: Mapped[str] = mapped_column(String(150), nullable=False)

    qr_token: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), unique=True, default=uuid.uuid4, index=True
    )

    status: Mapped[TicketStatus] = mapped_column(default=TicketStatus.RESERVED, index=True)
    scanned_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    scanned_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )

    payment_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("payments.id"), nullable=True
    )
