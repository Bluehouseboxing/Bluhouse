from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin, UUIDPKMixin


class Tenant(Base, UUIDPKMixin, TimestampMixin):
    """Single row today (Blue House). Exists so every table can carry
    tenant_id and the frontend can pull brand config instead of hardcoding
    it, making the future SaaS split a config change, not a rewrite."""

    __tablename__ = "tenants"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(60), unique=True, nullable=False)

    brand_primary_color: Mapped[str] = mapped_column(String(7), default="#0052FF")
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    nequi_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    daviplata_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    bank_transfer_info: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    whatsapp_phone_e164: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    whatsapp_warmup_until: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    whatsapp_daily_proactive_limit: Mapped[int] = mapped_column(default=150)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
