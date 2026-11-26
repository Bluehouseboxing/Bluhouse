"""Seed mínimo para tener un tenant y un SUPERADMIN reales con los que entrar por primera vez.
Idempotente: si el tenant ya existe no duplica nada; se puede correr varias veces.

Uso:
    SEED_ADMIN_PASSWORD='<contraseña de al menos 12 caracteres>' python -m app.seed

La contraseña del administrador NUNCA va en el código ni se imprime: se lee de SEED_ADMIN_PASSWORD
(obligatoria). Variables opcionales: SEED_ADMIN_NAME, SEED_ADMIN_PHONE, SEED_ADMIN_EMAIL.
"""

import asyncio
import os
import sys
from datetime import datetime, timedelta

from sqlalchemy import select

from app.core.security import hash_password
from app.core.timezone import BOGOTA, today_bogota
from app.db.session import AsyncSessionLocal
from app.models.class_session import ClassSession
from app.models.enums import ProgramTrack, SlotMode, UserRole
from app.models.membership import MembershipPlan
from app.models.tenant import Tenant
from app.models.user import User

# Lista de precios oficial del club (pesos COP). price_cents = pesos * 100.
# TODO(cliente): confirmar periodicidad y créditos de los programas. Hoy se siembran como mensuales
# e ilimitados (classes_included=None); los bonos de 1/4/8/12 entrenamientos sí son por cantidad.
PLANS: list[tuple[str, int, int, int | None]] = [
    # (nombre, precio en pesos, duración en días, clases incluidas; None = ilimitado)
    ("Emerald Full · Boxeo y preparación física", 389_000, 30, None),
    ("Golden Gloves · Boxeo", 299_000, 30, None),
    ("Golden Gloves AM · Boxeo", 252_000, 30, None),
    ("BETS · Preparación física", 252_000, 30, None),
    ("Kids · 6 a 12 años", 60_000, 30, None),
    ("1 entrenamiento", 41_000, 30, 1),
    ("4 entrenamientos", 134_000, 30, 4),
    ("8 entrenamientos", 235_000, 30, 8),
    ("12 entrenamientos", 280_000, 30, 12),
]


def _admin_password() -> str:
    password = os.environ.get("SEED_ADMIN_PASSWORD", "")
    if len(password) < 12:
        sys.exit("Falta SEED_ADMIN_PASSWORD (mínimo 12 caracteres). No hay contraseña por defecto, a propósito.")
    return password


async def seed() -> None:
    password = _admin_password()

    async with AsyncSessionLocal() as db:
        tenant = (await db.execute(select(Tenant).where(Tenant.slug == "blue-house"))).scalar_one_or_none()
        if tenant is None:
            tenant = Tenant(
                name="Blue House Boxing",
                slug="blue-house",
                brand_primary_color="#0053CC",
                whatsapp_phone_e164="+573058166733",
            )
            db.add(tenant)
            await db.flush()
            print(f"Tenant creado: {tenant.id}")
        else:
            print(f"Tenant ya existía: {tenant.id}")

        phone = os.environ.get("SEED_ADMIN_PHONE", "+573058166733")
        owner = (
            await db.execute(select(User).where(User.tenant_id == tenant.id, User.phone_e164 == phone))
        ).scalar_one_or_none()
        if owner is None:
            owner = User(
                tenant_id=tenant.id,
                role=UserRole.SUPERADMIN,
                full_name=os.environ.get("SEED_ADMIN_NAME", "Administrador Blue House"),
                email=os.environ.get("SEED_ADMIN_EMAIL"),
                phone_e164=phone,
                hashed_password=hash_password(password),
                is_active=True,
            )
            db.add(owner)
            print(f"Usuario SUPERADMIN creado ({phone}). Activa MFA en cuanto entres.")
        else:
            print("Usuario SUPERADMIN ya existía (no se modificó su contraseña).")

        existing = {
            name
            for (name,) in (
                await db.execute(select(MembershipPlan.name).where(MembershipPlan.tenant_id == tenant.id))
            ).all()
        }
        for name, pesos, days, classes in PLANS:
            if name not in existing:
                db.add(
                    MembershipPlan(
                        tenant_id=tenant.id,
                        name=name,
                        price_cents=pesos * 100,
                        duration_days=days,
                        classes_included=classes,
                    )
                )
                print(f"Plan creado: {name}")

        has_session = (
            await db.execute(select(ClassSession).where(ClassSession.tenant_id == tenant.id).limit(1))
        ).scalar_one_or_none()
        if has_session is None:
            await db.flush()
            tomorrow = today_bogota() + timedelta(days=1)
            starts_at = datetime(tomorrow.year, tomorrow.month, tomorrow.day, 6, 0, tzinfo=BOGOTA)
            db.add(
                ClassSession(
                    tenant_id=tenant.id,
                    coach_id=owner.id,
                    title="Boxeo Fundamentos",
                    program=ProgramTrack.BOX,
                    starts_at=starts_at,
                    ends_at=starts_at + timedelta(hours=1),
                    slot_mode=SlotMode.BAGS_ONLY,
                    capacity_bags=15,
                )
            )
            print("Clase de ejemplo creada")

        await db.commit()
        print("Seed completo.")


if __name__ == "__main__":
    asyncio.run(seed())
