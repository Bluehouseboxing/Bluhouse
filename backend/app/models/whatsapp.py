import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import DateTime, Integer, LargeBinary, SmallInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TenantScopedMixin, TimestampMixin, UUIDPKMixin
from app.models.enums import JobQueueStatus, JobQueueType


class WhatsappSession(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Baileys multi-file auth state, encrypted with the server SECRET_KEY
    (see core/security.py) and stored here instead of on Railway's ephemeral
    disk, so a redeploy of whatsapp-engine never forces a fresh QR scan."""

    __tablename__ = "whatsapp_sessions"

    label: Mapped[str] = mapped_column(String(60), default="primary")
    encrypted_auth_state: Mapped[Optional[bytes]] = mapped_column(LargeBinary, nullable=True)
    is_connected: Mapped[bool] = mapped_column(default=False)
    last_connected_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class WhatsappJobQueue(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Durable outbox. whatsapp-engine polls this with
    `SELECT ... FOR UPDATE SKIP LOCKED ORDER BY scheduled_for` instead of
    holding the queue in process memory, so a container restart never
    silently drops a pending reminder or ticket."""

    __tablename__ = "whatsapp_job_queue"

    job_type: Mapped[JobQueueType] = mapped_column(nullable=False)
    status: Mapped[JobQueueStatus] = mapped_column(default=JobQueueStatus.PENDING, index=True)

    to_phone_e164: Mapped[str] = mapped_column(String(20), nullable=False)
    text_body: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    media_file_key: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    scheduled_for: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    attempts: Mapped[int] = mapped_column(SmallInteger, default=0)
    last_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class WhatsappInboundLog(Base, UUIDPKMixin, TenantScopedMixin, TimestampMixin):
    """Raw inbound events, kept for audit and for the stateless state
    machine in FastAPI to look up 'what did this number last ask'."""

    __tablename__ = "whatsapp_inbound_log"

    from_phone_e164: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    message_type: Mapped[str] = mapped_column(String(20), nullable=False)
    raw_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    media_file_key: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
