import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import BookingStatus, ProgramTrack, SlotMode


class ClassSession(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "class_sessions"

    coach_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True
    )
    template_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("class_templates.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        comment="Set when this session was generated from a ClassTemplate; "
        "lets the generator detect an occurrence already exists for a "
        "given (template, date) and stay idempotent on repeat runs.",
    )

    title: Mapped[str] = mapped_column(String(120), nullable=False)
    program: Mapped[ProgramTrack] = mapped_column(nullable=False, default=ProgramTrack.BOX, index=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    ends_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    slot_mode: Mapped[SlotMode] = mapped_column(nullable=False)
    capacity_bags: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    capacity_headcount: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    cancellation_window_hours: Mapped[int] = mapped_column(Integer, default=3)

    bookings: Mapped[list["Booking"]] = relationship(back_populates="class_session")


class Booking(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Reserving a bag/spot and consuming a credit both happen under
    `SELECT ... FOR UPDATE` on the ClassSession / StudentProfile rows in the
    service layer, so two simultaneous requests can never oversell the last
    bag or drive classes_remaining negative."""

    __tablename__ = "bookings"

    class_session_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("class_sessions.id", ondelete="CASCADE"), index=True
    )
    class_session: Mapped["ClassSession"] = relationship(back_populates="bookings")

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True
    )

    status: Mapped[BookingStatus] = mapped_column(
        default=BookingStatus.CONFIRMED, index=True
    )
    waitlist_position: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    credit_consumed: Mapped[bool] = mapped_column(default=False)
    cancelled_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    checked_in_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
