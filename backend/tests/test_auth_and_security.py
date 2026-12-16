"""Autenticación y autorización: la base de datos manda sobre el contenido del token."""

import uuid
from datetime import datetime, timedelta, timezone

import jwt

from app.core.config import settings
from app.core.rate_limit import client_ip
from app.models.enums import UserRole

from .conftest import auth_cookies, make_tenant, make_user


async def test_sin_cookie_da_401(client):
    assert (await client.get("/api/v1/students")).status_code == 401


async def test_usuario_desactivado_pierde_acceso_aunque_su_token_siga_vigente(client, db):
    tenant = await make_tenant(db)
    admin = await make_user(db, tenant, UserRole.SUPERADMIN)
    await db.commit()
    cookies = auth_cookies(admin)
    assert (await client.get("/api/v1/students", cookies=cookies)).status_code == 200

    admin.is_active = False
    await db.commit()
    assert (await client.get("/api/v1/students", cookies=cookies)).status_code == 401


async def test_el_rol_sale_de_la_base_de_datos_no_del_token(client, db):
    """Token emitido como SUPERADMIN, pero el usuario hoy es STUDENT: no puede entrar a rutas de admin."""
    tenant = await make_tenant(db)
    user = await make_user(db, tenant, UserRole.SUPERADMIN)
    await db.commit()
    cookies = auth_cookies(user)
    user.role = UserRole.STUDENT
    await db.commit()
    assert (await client.get("/api/v1/students", cookies=cookies)).status_code == 403


async def test_token_sin_exp_se_rechaza(client, db):
    tenant = await make_tenant(db)
    admin = await make_user(db, tenant, UserRole.SUPERADMIN)
    await db.commit()
    forged = jwt.encode(
        {"sub": str(admin.id), "tenant_id": str(tenant.id), "role": "SUPERADMIN", "type": "access"},
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    assert (await client.get("/api/v1/students", cookies={"bh_access": forged})).status_code == 401


async def test_token_vencido_se_rechaza(client, db):
    tenant = await make_tenant(db)
    admin = await make_user(db, tenant, UserRole.SUPERADMIN)
    await db.commit()
    expired = jwt.encode(
        {
            "sub": str(admin.id), "tenant_id": str(tenant.id), "role": "SUPERADMIN", "type": "access",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    assert (await client.get("/api/v1/students", cookies={"bh_access": expired})).status_code == 401


async def test_token_de_usuario_inexistente_da_401(client):
    ghost = jwt.encode(
        {"sub": str(uuid.uuid4()), "tenant_id": str(uuid.uuid4()), "role": "SUPERADMIN", "type": "access",
         "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        settings.SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    assert (await client.get("/api/v1/students", cookies={"bh_access": ghost})).status_code == 401


async def test_rbac_alumno_no_accede_a_finanzas_ni_a_alumnos(client, db):
    tenant = await make_tenant(db)
    student = await make_user(db, tenant)
    await db.commit()
    for path in ("/api/v1/finance/summary", "/api/v1/students", "/api/v1/audit-logs"):
        assert (await client.get(path, cookies=auth_cookies(student))).status_code == 403, path


def test_rate_limit_ignora_x_forwarded_for_si_no_se_confia_en_el_proxy(monkeypatch):
    from starlette.requests import Request

    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", False)
    scope = {"type": "http", "headers": [(b"x-forwarded-for", b"1.1.1.1, 2.2.2.2")], "client": ("9.9.9.9", 1234)}
    assert client_ip(Request(scope)) == "9.9.9.9"


def test_rate_limit_usa_la_ultima_ip_del_proxy_de_confianza(monkeypatch):
    from starlette.requests import Request

    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", True)
    # La primera entrada la puede falsificar el cliente; la última la agrega el proxy.
    scope = {"type": "http", "headers": [(b"x-forwarded-for", b"6.6.6.6, 203.0.113.7")], "client": ("10.0.0.1", 1)}
    assert client_ip(Request(scope)) == "203.0.113.7"


def test_rate_limit_con_dos_proxies_de_confianza_toma_la_entrada_anterior(monkeypatch):
    from starlette.requests import Request

    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", True)
    monkeypatch.setattr(settings, "TRUSTED_PROXY_HOPS", 2)
    # Netlify (proxy del ERP) agrega la IP del cliente y Render agrega la de Netlify: la del cliente es la penúltima.
    scope = {"type": "http", "headers": [(b"x-forwarded-for", b"203.0.113.7, 198.51.100.9")], "client": ("10.0.0.1", 1)}
    assert client_ip(Request(scope)) == "203.0.113.7"
    # Con una sola entrada (llamadas servidor a servidor) se usa la que hay.
    scope["headers"] = [(b"x-forwarded-for", b"198.51.100.9")]
    assert client_ip(Request(scope)) == "198.51.100.9"


def test_database_url_de_neon_se_normaliza_para_asyncpg():
    from app.core.config import Settings

    s = Settings(
        SECRET_KEY="x" * 32,
        WHATSAPP_INTERNAL_WEBHOOK_SECRET="y",
        DATABASE_URL="postgresql://u:p@ep.neon.tech/db?sslmode=require&channel_binding=require",
    )
    assert s.DATABASE_URL == "postgresql+asyncpg://u:p@ep.neon.tech/db?ssl=require"
    assert Settings(SECRET_KEY="x" * 32, WHATSAPP_INTERNAL_WEBHOOK_SECRET="y", DATABASE_URL="postgresql+asyncpg://u:p@localhost/db").DATABASE_URL == "postgresql+asyncpg://u:p@localhost/db"


async def test_docs_y_openapi_ocultos_por_defecto(client):
    assert (await client.get("/docs")).status_code == 404
    assert (await client.get("/openapi.json")).status_code == 404


async def test_actor_ip_de_auditoria_ignora_x_forwarded_for_sin_proxy_de_confianza(client, db):
    from sqlalchemy import select

    from app.models.audit import AuditLog

    tenant = await make_tenant(db)
    admin = await make_user(db, tenant, UserRole.SUPERADMIN)
    await db.commit()
    res = await client.post(
        "/api/v1/membership-plans",
        json={"name": "Plan de prueba", "price_cents": 100000, "duration_days": 30, "classes_included": 4},
        cookies=auth_cookies(admin),
        headers={"X-Forwarded-For": "6.6.6.6"},
    )
    assert res.status_code == 200, res.text
    ips = (await db.execute(select(AuditLog.actor_ip))).scalars().all()
    assert ips and "6.6.6.6" not in ips
