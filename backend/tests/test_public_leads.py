"""Formulario del sitio -> lead en el CRM: validación, consentimiento, anti-spam y sin duplicados."""

import pytest
from sqlalchemy import select

from app.core.rate_limit import limiter
from app.models.crm import Lead
from app.models.enums import LeadChannel, LeadStatus, UserRole
from app.api.v1.endpoints.public import normalize_co_phone

from .conftest import auth_cookies, make_tenant, make_user


@pytest.fixture(autouse=True)
def _sin_limite():
    limiter.enabled = False
    yield
    limiter.enabled = True


def form(**over):
    return {"name": "Mariana Ortega", "phone": "300 123 4567", "interest": "BETS", "consent": True, "website": "", **over}


async def _post(client, **over):
    return await client.post("/public/v1/leads", json=form(**over))


async def test_crea_un_lead_web_en_el_crm_con_el_consentimiento_registrado(client, db):
    await make_tenant(db)
    await db.commit()
    res = await _post(client)
    assert res.status_code == 200 and res.json() == {"status": "received"}
    lead = (await db.execute(select(Lead))).scalar_one()
    assert lead.phone_e164 == "+573001234567" and lead.channel == LeadChannel.WEB_FORM and lead.status == LeadStatus.NEW
    assert lead.full_name == "Mariana Ortega" and "BETS" in lead.notes and "Autorizó" in lead.notes


async def test_sin_consentimiento_no_se_guarda_nada(client, db):
    await make_tenant(db)
    await db.commit()
    assert (await _post(client, consent=False)).status_code == 422
    assert (await db.execute(select(Lead))).first() is None


async def test_el_senuelo_anti_bots_responde_igual_pero_no_guarda(client, db):
    await make_tenant(db)
    await db.commit()
    res = await _post(client, website="http://spam.example")
    assert res.status_code == 200 and res.json() == {"status": "received"}
    assert (await db.execute(select(Lead))).first() is None


@pytest.mark.parametrize("phone", ["12345", "+1 202 555 0100", "abcdefghij", "200 123 4567", ""])
async def test_telefonos_invalidos_se_rechazan(client, db, phone):
    await make_tenant(db)
    await db.commit()
    assert (await _post(client, phone=phone)).status_code == 422


@pytest.mark.parametrize("raw,expected", [("3001234567", "+573001234567"), ("+57 300 123 4567", "+573001234567"), ("573001234567", "+573001234567"), ("(300) 123-4567", "+573001234567")])
def test_normaliza_celulares_colombianos(raw, expected):
    assert normalize_co_phone(raw) == expected


async def test_el_mismo_numero_no_duplica_el_lead(client, db):
    await make_tenant(db)
    await db.commit()
    await _post(client)
    again = await _post(client, name="Otra Persona", phone="+57 300 123 4567")
    assert again.status_code == 200  # no revela que ya existia
    assert len((await db.execute(select(Lead))).scalars().all()) == 1


@pytest.mark.parametrize("bad", ["<script>alert(1)</script>", "http://x.co", "a", "x@y.com"])
async def test_nombres_con_marcado_o_enlaces_se_rechazan(client, db, bad):
    await make_tenant(db)
    await db.commit()
    assert (await _post(client, name=bad)).status_code == 422


async def test_campos_extra_se_rechazan(client, db):
    await make_tenant(db)
    await db.commit()
    res = await client.post("/public/v1/leads", json={**form(), "status": "WON"})
    assert res.status_code == 422


async def test_un_interes_desconocido_cae_en_no_sabe(client, db):
    await make_tenant(db)
    await db.commit()
    await _post(client, interest="DROP TABLE")
    assert "No sabe" in (await db.execute(select(Lead))).scalar_one().notes


async def test_el_lead_aparece_en_las_notificaciones_del_admin(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    await _post(client)
    items = (await client.get("/api/v1/notifications", cookies=auth_cookies(admin))).json()
    assert any(i["id"] == "leads:1" for i in items)


async def test_el_limite_de_tasa_frena_el_abuso(client, db):
    await make_tenant(db)
    await db.commit()
    limiter.enabled = True
    limiter.reset()
    codes = [(await _post(client, phone=f"300 000 {i:04d}")).status_code for i in range(62)]
    assert 429 in codes and codes[:60] == [200] * 60
