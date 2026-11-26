"""API pública para el sitio web: sin auth, sin PII, cacheable y con cupos acotados."""

from app.models.enums import ProgramTrack, UserRole

from .conftest import make_class, make_plan, make_tenant, make_user


async def test_planes_publicos_en_pesos_y_con_cache(client, db):
    tenant = await make_tenant(db)
    await make_plan(db, tenant, name="BETS", price_cop=252_000)
    await make_plan(db, tenant, name="Kids", price_cop=60_000)
    await db.commit()

    res = await client.get("/public/v1/plans")
    assert res.status_code == 200
    assert "s-maxage" in res.headers["cache-control"]
    body = res.json()
    assert [p["name"] for p in body] == ["Kids", "BETS"]  # ordenados por precio
    assert body[0]["price_cop"] == 60_000 and body[1]["price_cop"] == 252_000
    for plan in body:
        assert set(plan) == {"name", "price_cop", "duration_days", "classes_included"}  # sin ids internos


async def test_horario_publico_offset_bogota_y_sin_datos_personales(client, db):
    tenant = await make_tenant(db)
    coach = await make_user(db, tenant, UserRole.COACH)
    await make_class(db, tenant, coach, program=ProgramTrack.BETS, capacity=30)
    await db.commit()

    res = await client.get("/public/v1/schedule?days=7")
    assert res.status_code == 200
    item = res.json()[0]
    assert item["starts_at"].endswith("-05:00")
    assert item["program"] == "BETS"
    assert item["spots_left"] == 10  # acotado: nunca revela el aforo real (30)
    assert item["available"] is True
    assert set(item) == {"title", "program", "starts_at", "ends_at", "spots_left", "available"}


async def test_horario_publico_filtra_por_programa_y_limita_la_ventana(client, db):
    tenant = await make_tenant(db)
    coach = await make_user(db, tenant, UserRole.COACH)
    await make_class(db, tenant, coach, program=ProgramTrack.BOX)
    await make_class(db, tenant, coach, program=ProgramTrack.BETS)
    await db.commit()

    only_box = (await client.get("/public/v1/schedule?program=BOX")).json()
    assert [c["program"] for c in only_box] == ["BOX"]
    assert (await client.get("/public/v1/schedule?days=61")).status_code == 422
    assert (await client.get("/public/v1/schedule?days=0")).status_code == 422


async def test_planes_inactivos_no_se_publican(client, db):
    tenant = await make_tenant(db)
    plan = await make_plan(db, tenant, name="Descontinuado")
    plan.is_active = False
    await db.commit()
    assert (await client.get("/public/v1/plans")).json() == []
