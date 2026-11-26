import uuid
from datetime import date, datetime
from typing import Optional

from sqlalchemy import ARRAY, BigInteger, Boolean, Date, DateTime, Enum, ForeignKey, Index, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import ProgramTrack, RiskLevel, UserRole


class User(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "users"
    __table_args__ = (
        Index("ix_users_tenant_phone", "tenant_id", "phone_e164", unique=True),
        Index("ix_users_tenant_email", "tenant_id", "email", unique=True),
    )

    role: Mapped[UserRole] = mapped_column(nullable=False, index=True)

    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    phone_e164: Mapped[str] = mapped_column(String(20), nullable=False)

    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)

    totp_secret: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)  # cifrado (ver core/crypto.py)
    mfa_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    totp_last_step: Mapped[Optional[int]] = mapped_column(BigInteger, nullable=True)  # anti-replay del código TOTP

    failed_login_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    locked_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    # Sube al cerrar sesión o cambiar la clave: los tokens emitidos antes dejan de valer.
    token_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    coach_profile: Mapped[Optional["CoachProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    partner_profile: Mapped[Optional["PartnerProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class StudentProfile(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Medical sheet, emergency contact and signed waiver captured at
    /registro, plus the fields the risk-of-churn radar reads directly."""

    __tablename__ = "student_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    user: Mapped["User"] = relationship(back_populates="student_profile")

    document_type: Mapped[str] = mapped_column(String(20), nullable=False)
    document_number: Mapped[str] = mapped_column(String(30), nullable=False)
    birth_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    medical_conditions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    injuries: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    emergency_contact_name: Mapped[str] = mapped_column(String(150), nullable=False)
    emergency_contact_phone: Mapped[str] = mapped_column(String(20), nullable=False)

    waiver_signed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    waiver_signature_image_key: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )

    classes_remaining: Mapped[int] = mapped_column(Integer, default=0)
    last_attendance_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    enrolled_programs: Mapped[list[ProgramTrack]] = mapped_column(
        ARRAY(Enum(ProgramTrack, name="programtrack", create_type=False)),
        default=list,
        server_default="{}",
        comment="BOX, BETS, o ambos -- determina que calendario de clases "
        "ve el alumno y a cuales puede reservar.",
    )

    risk_level: Mapped[RiskLevel] = mapped_column(default=RiskLevel.GREEN, index=True)

    whatsapp_activated: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        comment="True once the student has sent the gym's WhatsApp a first "
        "message, which is what exempts proactive messages from looking "
        "unsolicited to Meta's spam heuristics.",
    )


class CoachProfile(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "coach_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    user: Mapped["User"] = relationship(back_populates="coach_profile")

    rate_per_class_cents: Mapped[int] = mapped_column(Integer, default=0)
    rate_per_student_cents: Mapped[int] = mapped_column(Integer, default=0)
    occupancy_bonus_cents: Mapped[int] = mapped_column(Integer, default=0)
    occupancy_bonus_threshold_pct: Mapped[int] = mapped_column(Integer, default=80)


class PartnerProfile(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    __tablename__ = "partner_profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True
    )
    user: Mapped["User"] = relationship(back_populates="partner_profile")

    equity_percentage: Mapped[int] = mapped_column(
        Integer, nullable=False, comment="Basis points (10000 = 100.00%)."
    )
