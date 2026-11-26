"""Paneles de Alumno/Coach: cada endpoint solo devuelve datos del usuario autenticado."""

from datetime import date, datetime, timedelta, timezone

from app.models.class_session import Booking
from app.models.enums import BookingStatus, MembershipStatus, ProgramTrack, UserRole
from app.services.me import _streak_weeks

from .conftest import auth_cookies, make_class, make_membership, make_plan, make_tenant, make_user


async def _book(db, tenant, student, cls, status=BookingStatus.CONFIRMED, checked_in_at=None):
    b = Booking(tenant_id=tenant.id, class_session_id=cls.id, student_id=student.id, status=status, checked_in_at=checked_in_at)
    db.add(b)
    await db.flush()
    return b


async def test_bookings_me_solo_lista_las_proximas_del_alumno(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    ana = await make_user(db, t, credits=5)
    luis = await make_user(db, t, credits=5)
    futura = await make_class(db, t, coach, hours_ahead=30)
    pasada = await make_class(db, t, coach, hours_ahead=-30)
    await _book(db, t, ana, futura)
    await _book(db, t, ana, pasada)  # ya paso: no aparece
    await _book(db, t, ana, futura, status=BookingStatus.CANCELLED)  # cancelada: no aparece
    await _book(db, t, luis, futura)  # de otro alumno: no aparece
    await db.commit()

    res = await client.get("/api/v1/bookings/me", cookies=auth_cookies(ana))
    assert res.status_code == 200, res.text
    body = res.json()
    assert len(body) == 1
    assert body[0]["class_id"] == str(futura.id) and body[0]["status"] == "CONFIRMED"


async def test_bookings_me_exige_rol_alumno(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    await db.commit()
    assert (await client.get("/api/v1/bookings/me", cookies=auth_cookies(coach))).status_code == 403
    assert (await client.get("/api/v1/bookings/me")).status_code == 401


async def test_students_me_resume_membresia_y_racha(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    ana = await make_user(db, t, credits=6, programs=[ProgramTrack.BOX])
    plan = await make_plan(db, t, classes=8, name="Golden Gloves 8")
    await make_membership(db, t, ana, plan, expires_in_days=12)
    now = datetime.now(timezone.utc)
    for days_ago in (1, 8):  # esta semana y la anterior => racha de al menos 2
        cls = await make_class(db, t, coach, hours_ahead=-24 * days_ago)
        await _book(db, t, ana, cls, status=BookingStatus.ATTENDED, checked_in_at=now - timedelta(days=days_ago))
    await db.commit()

    res = await client.get("/api/v1/students/me", cookies=auth_cookies(ana))
    assert res.status_code == 200, res.text
    me = res.json()
    assert me["classes_remaining"] == 6 and me["unlimited"] is False
    assert me["plan_name"] == "Golden Gloves 8" and me["membership_active"] is True
    assert me["enrolled_programs"] == ["BOX"]
    assert me["attended_last_30_days"] == 2
    assert me["streak_weeks"] >= 2


async def test_students_me_plan_ilimitado_y_sin_membresia(client, db):
    t = await make_tenant(db)
    ilimitado = await make_user(db, t, credits=0)
    sin_plan = await make_user(db, t, credits=0)
    plan = await make_plan(db, t, classes=None)
    await make_membership(db, t, ilimitado, plan, expires_in_days=5)
    await db.commit()

    a = (await client.get("/api/v1/students/me", cookies=auth_cookies(ilimitado))).json()
    assert a["unlimited"] is True and a["membership_active"] is True
    b = (await client.get("/api/v1/students/me", cookies=auth_cookies(sin_plan))).json()
    assert b["membership_active"] is False and b["plan_name"] is None and b["membership_expires_on"] is None


async def test_membresia_vencida_no_cuenta_como_activa(client, db):
    t = await make_tenant(db)
    ana = await make_user(db, t, credits=3)
    plan = await make_plan(db, t, classes=8)
    await make_membership(db, t, ana, plan, expires_in_days=-2, status=MembershipStatus.ACTIVE)
    await db.commit()
    assert (await client.get("/api/v1/students/me", cookies=auth_cookies(ana))).json()["membership_active"] is False


async def test_roster_solo_para_el_coach_de_la_clase_o_el_admin(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    otro_coach = await make_user(db, t, UserRole.COACH)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    ana = await make_user(db, t, credits=5)
    cls = await make_class(db, t, coach)
    await _book(db, t, ana, cls)
    await db.commit()

    ok = await client.get(f"/api/v1/classes/{cls.id}/roster", cookies=auth_cookies(coach))
    assert ok.status_code == 200 and [r["student_name"] for r in ok.json()] == [ana.full_name]
    assert (await client.get(f"/api/v1/classes/{cls.id}/roster", cookies=auth_cookies(admin))).status_code == 200
    assert (await client.get(f"/api/v1/classes/{cls.id}/roster", cookies=auth_cookies(otro_coach))).status_code == 403
    assert (await client.get(f"/api/v1/classes/{cls.id}/roster", cookies=auth_cookies(ana))).status_code == 403


async def test_roster_no_cruza_tenants(client, db):
    t1, t2 = await make_tenant(db), await make_tenant(db)
    coach1 = await make_user(db, t1, UserRole.COACH)
    coach2 = await make_user(db, t2, UserRole.COACH)
    cls = await make_class(db, t1, coach1)
    await db.commit()
    assert (await client.get(f"/api/v1/classes/{cls.id}/roster", cookies=auth_cookies(coach2))).status_code == 404


async def test_coaches_me_cuenta_clases_y_alumnos_en_riesgo(client, db):
    from app.models.enums import RiskLevel
    from app.models.user import StudentProfile
    from sqlalchemy import select

    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    riesgo = await make_user(db, t, credits=2)
    bien = await make_user(db, t, credits=2)
    cls = await make_class(db, t, coach, hours_ahead=48)
    await _book(db, t, riesgo, cls)
    await _book(db, t, bien, cls)
    profile = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == riesgo.id))).scalar_one()
    profile.risk_level = RiskLevel.RED
    await db.commit()

    res = await client.get("/api/v1/coaches/me", cookies=auth_cookies(coach))
    assert res.status_code == 200, res.text
    body = res.json()
    assert [s["id"] for s in body["students_at_risk"]] == [str(riesgo.id)]
    assert body["payroll_estimate_cents"] >= 0
    assert (await client.get("/api/v1/coaches/me", cookies=auth_cookies(riesgo))).status_code == 403


def test_racha_de_semanas():
    hoy = date(2026, 11, 26)  # jueves
    lunes = hoy - timedelta(days=hoy.weekday())
    assert _streak_weeks([], hoy) == 0
    assert _streak_weeks([hoy], hoy) == 1
    # entreno las dos semanas anteriores pero aun no esta semana: la racha sigue viva
    assert _streak_weeks([lunes - timedelta(days=2), lunes - timedelta(days=9)], hoy) == 2
    # hueco de una semana la corta
    assert _streak_weeks([hoy, lunes - timedelta(days=9)], hoy) == 1


async def test_lista_de_alumnos_incluye_plan_e_ilimitado(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    ilim = await make_user(db, t, credits=0)
    bono = await make_user(db, t, credits=3)
    p_ilim = await make_plan(db, t, classes=None, name="Golden Gloves")
    p_bono = await make_plan(db, t, classes=8, name="8 entrenamientos")
    await make_membership(db, t, ilim, p_ilim, expires_in_days=10)
    await make_membership(db, t, bono, p_bono, expires_in_days=10)
    await db.commit()
    rows = {r["id"]: r for r in (await client.get("/api/v1/students", cookies=auth_cookies(admin))).json()}
    assert rows[str(ilim.id)]["unlimited"] is True and rows[str(ilim.id)]["plan_name"] == "Golden Gloves"
    assert rows[str(bono.id)]["unlimited"] is False and rows[str(bono.id)]["classes_remaining"] == 3
