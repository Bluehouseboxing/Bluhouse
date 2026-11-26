"""Pruebas contra un Postgres REAL (nunca SQLite: el código usa FOR UPDATE, enums nativos y ARRAY).

Local:
    initdb -D /tmp/bhpg -U postgres --auth=trust && pg_ctl -D /tmp/bhpg -o "-p 54329 -k /tmp" start
    createdb -h /tmp -p 54329 -U postgres bh_test
    TEST_DATABASE_URL=postgresql+asyncpg://postgres@localhost:54329/bh_test pytest

Sin TEST_DATABASE_URL las pruebas se omiten (no fallan) para no romper entornos sin base de datos.
El esquema se crea con `alembic upgrade head`, así las migraciones también quedan probadas.
"""

import os
import subprocess
import sys
import uuid
from datetime import date, datetime, timedelta, timezone

import pytest

TEST_DB = os.environ.get("TEST_DATABASE_URL")
if not TEST_DB:
    pytest.skip("TEST_DATABASE_URL no definido: se omiten las pruebas de integración", allow_module_level=True)

# Settings exige estas variables al importar app.*; se fijan ANTES de importar la app.
os.environ["DATABASE_URL"] = TEST_DB
os.environ.setdefault("SECRET_KEY", "test-secret-key-solo-para-pruebas-0123456789")
os.environ.setdefault("WHATSAPP_INTERNAL_WEBHOOK_SECRET", "test-webhook-secret")
os.environ.setdefault("COOKIE_SECURE", "false")
# Los tests de pagos/cierres usan admins sin MFA; la exigencia tiene sus propios tests (test_payments_and_auth).
os.environ.setdefault("REQUIRE_ADMIN_MFA", "false")

import httpx  # noqa: E402
from sqlalchemy import text  # noqa: E402

from app.core import deps  # noqa: E402
from app.core.security import create_access_token, hash_password  # noqa: E402
from app.db.session import AsyncSessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.class_session import ClassSession  # noqa: E402
from app.models.enums import MembershipStatus, ProgramTrack, SlotMode, UserRole  # noqa: E402
from app.models.membership import Membership, MembershipPlan  # noqa: E402
from app.models.tenant import Tenant  # noqa: E402
from app.models.user import StudentProfile, User  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _migrate_schema():
    """Esquema limpio vía Alembic (también valida las migraciones de punta a punta)."""
    import asyncio

    import asyncpg

    async def _reset_schema():
        # Se recrea el esquema completo: el `downgrade base` de las migraciones no elimina los tipos ENUM,
        # así que repetir upgrade sobre una BD usada fallaba con "el tipo ya existe".
        conn = await asyncpg.connect(TEST_DB.replace("postgresql+asyncpg://", "postgresql://"))
        try:
            await conn.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        finally:
            await conn.close()

    asyncio.run(_reset_schema())
    backend_dir = os.path.dirname(os.path.dirname(__file__))
    env = {**os.environ, "DATABASE_URL": TEST_DB}
    result = subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=backend_dir, env=env, capture_output=True, text=True)
    assert result.returncode == 0, result.stderr[-2000:]


@pytest.fixture(autouse=True)
async def _clean_db():
    deps._tenant_cache = None
    async with engine.begin() as conn:
        tables = (
            await conn.execute(text("select tablename from pg_tables where schemaname='public' and tablename <> 'alembic_version'"))
        ).scalars().all()
        if tables:
            await conn.execute(text("TRUNCATE " + ", ".join(f'"{t}"' for t in tables) + " RESTART IDENTITY CASCADE"))
    yield
    deps._tenant_cache = None


@pytest.fixture
async def db():
    async with AsyncSessionLocal() as session:
        yield session


@pytest.fixture
async def client():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


# ---------------------------------------------------------------- fábricas

async def make_tenant(db) -> Tenant:
    t = Tenant(name="Blue House Boxing", slug=f"bh-{uuid.uuid4().hex[:6]}")
    db.add(t)
    await db.flush()
    return t


async def make_user(db, tenant, role=UserRole.STUDENT, *, active=True, programs=None, credits=0) -> User:
    n = uuid.uuid4().int % 10**8
    u = User(
        tenant_id=tenant.id,
        role=role,
        full_name=f"Usuario {n}",
        phone_e164=f"+5730{n:08d}",
        hashed_password=hash_password("clave-de-prueba-123"),
        is_active=active,
    )
    db.add(u)
    await db.flush()
    if role == UserRole.STUDENT:
        db.add(
            StudentProfile(
                tenant_id=tenant.id,
                user_id=u.id,
                document_type="CC",
                document_number=str(n),
                emergency_contact_name="Contacto",
                emergency_contact_phone="+573001112233",
                classes_remaining=credits,
                enrolled_programs=programs if programs is not None else [],
            )
        )
    await db.flush()
    return u


async def make_plan(db, tenant, *, classes=None, price_cop=252_000, name="Plan") -> MembershipPlan:
    p = MembershipPlan(tenant_id=tenant.id, name=name, price_cents=price_cop * 100, duration_days=30, classes_included=classes)
    db.add(p)
    await db.flush()
    return p


async def make_membership(db, tenant, student, plan, *, expires_in_days=20, status=MembershipStatus.ACTIVE) -> Membership:
    today = date.today()
    m = Membership(
        tenant_id=tenant.id,
        student_id=student.id,
        plan_id=plan.id,
        starts_on=today - timedelta(days=10),
        expires_on=today + timedelta(days=expires_in_days),
        status=status,
    )
    db.add(m)
    await db.flush()
    return m


async def make_class(db, tenant, coach, *, program=ProgramTrack.BOX, capacity=5, hours_ahead=24) -> ClassSession:
    start = datetime.now(timezone.utc) + timedelta(hours=hours_ahead)
    c = ClassSession(
        tenant_id=tenant.id,
        coach_id=coach.id,
        title="Boxeo Fundamentos",
        program=program,
        starts_at=start,
        ends_at=start + timedelta(hours=1),
        slot_mode=SlotMode.BAGS_ONLY,
        capacity_bags=capacity,
    )
    db.add(c)
    await db.flush()
    return c


def auth_cookies(user: User) -> dict[str, str]:
    return {"bh_access": create_access_token(user_id=user.id, tenant_id=user.tenant_id, role=user.role)}
