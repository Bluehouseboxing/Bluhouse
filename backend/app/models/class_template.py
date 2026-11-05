import uuid
from datetime import date, time
from typing import Optional

from sqlalchemy import Boolean, Date, ForeignKey, Integer, SmallInteger, String, Time
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import ProgramTrack, SlotMode


class ClassTemplate(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """A recurring weekly slot (e.g. 'Boxeo Fundamentos, Lun/Mie/Vie 6:00
    a.m.'). `services.classes.generate_sessions` turns this into concrete
    ClassSession rows a few weeks ahead -- the template itself never takes
    bookings, only the generated sessions do."""

    __tablename__ = "class_templates"

    coach_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), index=True
    )

    title: Mapped[str] = mapped_column(String(120), nullable=False)
    program: Mapped[ProgramTrack] = mapped_column(nullable=False, default=ProgramTrack.BOX, index=True)
    day_of_week: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, comment="0=Monday ... 6=Sunday (Python's date.weekday())"
    )
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=60)

    slot_mode: Mapped[SlotMode] = mapped_column(nullable=False)
    capacity_bags: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    capacity_headcount: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    cancellation_window_hours: Mapped[int] = mapped_column(Integer, default=3)

    valid_from: Mapped[date] = mapped_column(Date, nullable=False)
    valid_until: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
