"""Seed mínimo para tener un tenant y un SUPERADMIN reales con los que
entrar al sistema por primera vez. Idempotente: si el tenant ya existe,
no duplica nada -- se puede correr varias veces sin romper datos.

Uso: python -m app.seed
"""

import asyncio
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.class_session import ClassSession
from app.models.enums import SlotMode, UserRole
from app.models.membership import MembershipPlan
from app.models.tenant import Tenant
from app.models.user import User


async def seed() -> None:
    async with AsyncSessionLocal() as db:
        tenant = (await db.execute(select(Tenant).where(Tenant.slug == "blue-house"))).scalar_one_or_none()
        if tenant is None:
            tenant = Tenant(
                name="Blue House Boxing",
                slug="blue-house",
                brand_primary_color="#1E4FEB",
                nequi_number="3004567890",
                whatsapp_phone_e164="+573004567890",
            )
            db.add(tenant)
            await db.flush()
            print(f"Tenant creado: {tenant.id}")
        else:
            print(f"Tenant ya existia: {tenant.id}")

        owner = (
            await db.execute(select(User).where(User.tenant_id == tenant.id, User.phone_e164 == "+573001234567"))
        ).scalar_one_or_none()
        if owner is None:
            owner = User(
                tenant_id=tenant.id,
                role=UserRole.SUPERADMIN,
                full_name="Esteban Arias",
                email="esteban@bluehouseboxing.com",
                phone_e164="+573001234567",
                hashed_password=hash_password("BlueHouse2026!"),
                is_active=True,
            )
            db.add(owner)
            print("Usuario SUPERADMIN creado: +573001234567 / BlueHouse2026!")
        else:
            print("Usuario SUPERADMIN ya existia")

        existing_plan_names = {
            name
            for (name,) in (
                await db.execute(select(MembershipPlan.name).where(MembershipPlan.tenant_id == tenant.id))
            ).all()
        }
        wanted_plans = [
            MembershipPlan(
                tenant_id=tenant.id,
                name="Tiquetera 8 clases",
                price_cents=14000000,
                duration_days=30,
                classes_included=8,
            ),
            MembershipPlan(
                tenant_id=tenant.id,
                name="Tiquetera 18 clases",
                price_cents=24000000,
                duration_days=30,
                classes_included=18,
            ),
            MembershipPlan(
                tenant_id=tenant.id,
                name="Mensualidad Ilimitada",
                price_cents=18000000,
                duration_days=30,
                classes_included=None,
            ),
        ]
        for wanted in wanted_plans:
            if wanted.name not in existing_plan_names:
                db.add(wanted)
                print(f"Plan creado: {wanted.name}")

        existing_session = (
            await db.execute(select(ClassSession).where(ClassSession.tenant_id == tenant.id))
        ).scalar_one_or_none()
        if existing_session is None and owner is not None:
            await db.flush()
            tomorrow = date.today() + timedelta(days=1)
            bogota = timezone(timedelta(hours=-5))
            starts_at = datetime(tomorrow.year, tomorrow.month, tomorrow.day, 6, 0, tzinfo=bogota)
            db.add(
                ClassSession(
                    tenant_id=tenant.id,
                    coach_id=owner.id,
                    title="Boxeo Fundamentos",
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
