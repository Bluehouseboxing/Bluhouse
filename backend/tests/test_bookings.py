"""Reglas de reserva: membresía vigente, programa inscrito, planes ilimitados y concurrencia."""

import asyncio

from sqlalchemy import select

from app.db.session import AsyncSessionLocal
from app.models.class_session import Booking
from app.models.enums import BookingStatus, MembershipStatus, ProgramTrack, UserRole
from app.models.user import StudentProfile
from app.services.bookings import reserve_class

from .conftest import auth_cookies, make_class, make_membership, make_plan, make_tenant, make_user


async def _setup(db, *, plan_classes=8, credits=8, programs=None, expires_in_days=20, status=MembershipStatus.ACTIVE, with_membership=True):
    tenant = await make_tenant(db)
    coach = await make_user(db, tenant, UserRole.COACH)
    student = await make_user(db, tenant, credits=credits, programs=programs)
    plan = await make_plan(db, tenant, classes=plan_classes)
    if with_membership:
        await make_membership(db, tenant, student, plan, expires_in_days=expires_in_days, status=status)
    cls = await make_class(db, tenant, coach)
    await db.commit()
    return tenant, student, cls


async def _reserve(client, student, cls):
    return await client.post("/api/v1/bookings", json={"class_session_id": str(cls.id)}, cookies=auth_cookies(student))


async def test_reserva_confirmada_consume_un_credito(client, db):
    _, student, cls = await _setup(db)
    res = await _reserve(client, student, cls)
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "CONFIRMED"
    profile = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == student.id))).scalar_one()
    await db.refresh(profile)
    assert profile.classes_remaining == 7


async def test_sin_membresia_activa_no_puede_reservar(client, db):
    _, student, cls = await _setup(db, with_membership=False)
    res = await _reserve(client, student, cls)
    assert res.status_code == 402
    assert "membership" in res.json()["detail"].lower()


async def test_membresia_vencida_no_puede_reservar_aunque_queden_creditos(client, db):
    _, student, cls = await _setup(db, expires_in_days=-3)
    res = await _reserve(client, student, cls)
    assert res.status_code == 402


async def test_membresia_cancelada_no_puede_reservar(client, db):
    _, student, cls = await _setup(db, status=MembershipStatus.CANCELLED)
    assert (await _reserve(client, student, cls)).status_code == 402


async def test_alumno_no_inscrito_en_el_programa_recibe_403(client, db):
    _, student, cls = await _setup(db, programs=[ProgramTrack.BETS])  # la clase es BOX
    res = await _reserve(client, student, cls)
    assert res.status_code == 403


async def test_alumno_inscrito_en_el_programa_si_puede(client, db):
    _, student, cls = await _setup(db, programs=[ProgramTrack.BOX, ProgramTrack.BETS])
    assert (await _reserve(client, student, cls)).status_code == 200


async def test_sin_creditos_en_plan_con_cupo_numerico_da_402(client, db):
    _, student, cls = await _setup(db, credits=0)
    assert (await _reserve(client, student, cls)).status_code == 402


async def test_plan_ilimitado_reserva_sin_creditos_y_no_los_consume(client, db):
    _, student, cls = await _setup(db, plan_classes=None, credits=0)
    res = await _reserve(client, student, cls)
    assert res.status_code == 200, res.text
    profile = (await db.execute(select(StudentProfile).where(StudentProfile.user_id == student.id))).scalar_one()
    await db.refresh(profile)
    assert profile.classes_remaining == 0
    booking = (await db.execute(select(Booking).where(Booking.student_id == student.id))).scalar_one()
    assert booking.credit_consumed is False


async def test_doble_reserva_misma_clase_da_409(client, db):
    _, student, cls = await _setup(db)
    assert (await _reserve(client, student, cls)).status_code == 200
    assert (await _reserve(client, student, cls)).status_code == 409


async def test_ultimo_cupo_concurrente_solo_un_confirmado(db):
    """5 alumnos reservan a la vez el último saco: exactamente 1 CONFIRMED, el resto en lista de espera."""
    tenant = await make_tenant(db)
    coach = await make_user(db, tenant, UserRole.COACH)
    plan = await make_plan(db, tenant, classes=8)
    cls = await make_class(db, tenant, coach, capacity=1)
    students = []
    for _ in range(5):
        s = await make_user(db, tenant, credits=8)
        await make_membership(db, tenant, s, plan)
        students.append(s)
    await db.commit()

    async def attempt(student):
        async with AsyncSessionLocal() as session:
            return await reserve_class(session, tenant_id=tenant.id, student_id=student.id, class_session_id=cls.id)

    results = await asyncio.gather(*(attempt(s) for s in students), return_exceptions=True)
    assert not [r for r in results if isinstance(r, Exception)], results
    statuses = sorted(r.status.value for r in results)
    assert statuses.count("CONFIRMED") == 1
    assert statuses.count("WAITLISTED") == 4
    positions = sorted(r.waitlist_position for r in results if r.status == BookingStatus.WAITLISTED)
    assert positions == [1, 2, 3, 4]


async def test_membresia_que_vence_antes_de_la_clase_no_permite_reservarla(client, db):
    """Vigente hoy pero vence en 2 días: una clase dentro de 5 días queda fuera de la cobertura."""
    from .conftest import make_class as _mk

    tenant, student, _ = await _setup(db, expires_in_days=2)
    from sqlalchemy import select as _sel
    from app.models.user import User as _U
    coach = (await db.execute(_sel(_U).where(_U.role == UserRole.COACH))).scalars().first()
    far_class = await _mk(db, tenant, coach, hours_ahead=24 * 5)
    await db.commit()
    res = await _reserve(client, student, far_class)
    assert res.status_code == 402
