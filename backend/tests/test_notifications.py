"""Notificaciones derivadas: cada rol ve solo lo que le corresponde y nada duplicado/viejo."""

from datetime import date, timedelta

from app.models.crm import Lead
from app.models.enums import BookingStatus, LeadStatus, MembershipStatus, PaymentMethod, PaymentSource, PaymentStatus, RiskLevel, UserRole
from app.models.finance import Payment
from app.models.class_session import Booking
from app.models.user import StudentProfile
from sqlalchemy import select

from .conftest import auth_cookies, make_class, make_membership, make_plan, make_tenant, make_user


async def _get(client, user):
    res = await client.get("/api/v1/notifications", cookies=auth_cookies(user))
    assert res.status_code == 200, res.text
    return res.json()


def _ids(items):
    return {i["id"] for i in items}


async def test_requiere_sesion(client):
    assert (await client.get("/api/v1/notifications")).status_code == 401


async def test_admin_ve_comprobantes_leads_y_alumnos_en_alerta(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    ana = await make_user(db, t, credits=1)
    db.add(Payment(tenant_id=t.id, source=PaymentSource.MEMBERSHIP, method=PaymentMethod.NEQUI, status=PaymentStatus.PENDING_REVIEW, amount_cents=25_200_000, payer_user_id=ana.id))
    db.add(Payment(tenant_id=t.id, source=PaymentSource.MEMBERSHIP, method=PaymentMethod.CASH, status=PaymentStatus.APPROVED, amount_cents=1_000_000, payer_user_id=ana.id))
    db.add(Lead(tenant_id=t.id, phone_e164="+573001110000", status=LeadStatus.NEW))
    db.add(Lead(tenant_id=t.id, phone_e164="+573001110001", status=LeadStatus.WON))
    profile = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == ana.id))).scalar_one()
    profile.risk_level = RiskLevel.RED
    await db.commit()

    items = await _get(client, admin)
    ids = _ids(items)
    assert "vouchers:1" in ids  # solo cuenta el pendiente, no el aprobado
    assert "leads:1" in ids  # solo el NEW
    assert "risk:1" in ids
    titles = " ".join(i["title"] for i in items)
    assert "1 comprobante por revisar" in titles and "1 lead nuevo sin contactar" in titles


async def test_admin_sin_pendientes_no_recibe_avisos_de_negocio(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    ids = _ids(await _get(client, admin))
    assert not any(i.startswith(("vouchers", "leads", "risk", "expiring")) for i in ids)


async def test_admin_de_un_club_no_ve_datos_de_otro(client, db):
    t1, t2 = await make_tenant(db), await make_tenant(db)
    admin1 = await make_user(db, t1, UserRole.SUPERADMIN)
    db.add(Lead(tenant_id=t2.id, phone_e164="+573009990000", status=LeadStatus.NEW))
    await db.commit()
    assert not any(i.startswith("leads") for i in _ids(await _get(client, admin1)))


async def test_alumno_membresia_por_vencer_y_recordatorio_de_clase(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    ana = await make_user(db, t, credits=3)
    plan = await make_plan(db, t, classes=8)
    await make_membership(db, t, ana, plan, expires_in_days=2)
    cls = await make_class(db, t, coach, hours_ahead=5)
    b = Booking(tenant_id=t.id, class_session_id=cls.id, student_id=ana.id, status=BookingStatus.CONFIRMED)
    db.add(b)
    await db.commit()

    items = await _get(client, ana)
    kinds = {i["kind"] for i in items}
    assert {"MEMBERSHIP", "CLASS_REMINDER"} <= kinds
    assert any("vence en 2 dias" in i["title"] for i in items)
    assert any(i["id"] == f"booking:{b.id}" for i in items)


async def test_alumno_con_membresia_vencida_se_le_avisa(client, db):
    t = await make_tenant(db)
    ana = await make_user(db, t, credits=3)
    plan = await make_plan(db, t, classes=8)
    await make_membership(db, t, ana, plan, expires_in_days=-4, status=MembershipStatus.ACTIVE)
    await db.commit()
    assert any(i["title"] == "Tu membresia vencio" for i in await _get(client, ana))


async def test_alumno_no_ve_avisos_de_negocio_ni_de_otros(client, db):
    t = await make_tenant(db)
    ana = await make_user(db, t, credits=3)
    luis = await make_user(db, t, credits=3)
    plan = await make_plan(db, t, classes=8)
    await make_membership(db, t, luis, plan, expires_in_days=1)  # el de Luis vence, no el de Ana
    db.add(Lead(tenant_id=t.id, phone_e164="+573001112222", status=LeadStatus.NEW))
    await db.commit()
    assert await _get(client, ana) == []


async def test_coach_solo_ve_sus_clases_de_las_proximas_24h(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    otro = await make_user(db, t, UserRole.COACH)
    mia = await make_class(db, t, coach, hours_ahead=6)
    await make_class(db, t, coach, hours_ahead=72)  # lejana
    await make_class(db, t, otro, hours_ahead=6)  # de otro
    await db.commit()
    items = await _get(client, coach)
    assert _ids(items) == {f"class:{mia.id}"}


async def test_socio_no_recibe_avisos_operativos(client, db):
    t = await make_tenant(db)
    socio = await make_user(db, t, UserRole.PARTNER)
    db.add(Lead(tenant_id=t.id, phone_e164="+573001113333", status=LeadStatus.NEW))
    await db.commit()
    assert await _get(client, socio) == []


async def test_bookings_me_avisa_si_cancelar_quema_el_credito(client, db):
    t = await make_tenant(db)
    coach = await make_user(db, t, UserRole.COACH)
    ana = await make_user(db, t, credits=5)
    lejana = await make_class(db, t, coach, hours_ahead=48)
    cercana = await make_class(db, t, coach, hours_ahead=1)  # ventana por defecto: 3 h
    for c in (lejana, cercana):
        db.add(Booking(tenant_id=t.id, class_session_id=c.id, student_id=ana.id, status=BookingStatus.CONFIRMED))
    await db.commit()

    rows = (await client.get("/api/v1/bookings/me", cookies=auth_cookies(ana))).json()
    by_class = {r["class_id"]: r for r in rows}
    assert by_class[str(lejana.id)]["cancel_refunds_credit"] is True
    assert by_class[str(cercana.id)]["cancel_refunds_credit"] is False
    assert by_class[str(cercana.id)]["cancellation_window_hours"] == 3


async def test_aviso_de_horario_usa_nombre_legible_del_programa(client, db, monkeypatch):
    from app.models.enums import ProgramTrack
    from app.services import notifications as svc

    async def fake_compliance(db, *, tenant_id):
        return [{"program": ProgramTrack.BOX_KIDS, "next_month_published": False, "sessions_published": 0, "deadline": date(2026, 11, 28), "days_until_deadline": 2, "is_overdue": False}]

    monkeypatch.setattr(svc, "get_schedule_compliance", fake_compliance)
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    titles = [i["title"] for i in await _get(client, admin)]
    assert "Horario de Box Kids del proximo mes sin publicar" in titles
    assert not any("BOX_KIDS" in t for t in titles)
