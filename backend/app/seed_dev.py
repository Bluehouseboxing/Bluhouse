"""DATOS DE DESARROLLO realistas para poder ver y probar el ERP con vida (alumnos, clases, pagos, leads...).

SOLO LOCAL: se niega a correr si DATABASE_URL no apunta a localhost/127.0.0.1. Todo lo que crea lleva el correo
`@dev.bluehouse.local`, y `--reset` borra solo eso. NO es el modo demo de la app: son filas reales en tu base local.

    .venv/bin/python -m app.seed_dev            # crea (si no existen)
    .venv/bin/python -m app.seed_dev --reset    # borra lo de desarrollo y lo vuelve a crear

Las cuentas de prueba comparten UNA clave aleatoria que se guarda en backend/.dev-credentials (ignorado por git,
permisos 600) y nunca se imprime. Requiere LOCAL_STORAGE_DIR para los comprobantes de ejemplo.
"""

import asyncio
import random
import secrets
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

from sqlalchemy import delete, select, update

from app.core.config import settings
from app.core.security import hash_password
from app.core.timezone import BOGOTA, today_bogota
from app.db.session import AsyncSessionLocal
from app.models.audit import AuditLog
from app.models.class_session import Booking, ClassSession
from app.models.crm import Lead
from app.models.enums import (
    BookingStatus, LeadChannel, LeadStatus, MembershipStatus, PaymentMethod, PaymentSource, PaymentStatus,
    ProgramTrack, RiskLevel, SlotMode, UserRole,
)
from app.models.event import Event, EventTicketType
from app.models.finance import Expense, Payment
from app.models.membership import Membership, MembershipPlan
from app.models.tenant import Tenant
from app.models.user import CoachProfile, PartnerProfile, StudentProfile, User
from app.schemas.finance import PaymentCreate

DEV_DOMAIN = "@dev.bluehouse.local"
CREDENTIALS_FILE = Path(__file__).resolve().parents[1] / ".dev-credentials"
rng = random.Random(20261126)  # semilla fija: los mismos datos cada vez

FIRST = ["Camila", "Santiago", "Valentina", "Mateo", "Sofía", "Sebastián", "Isabella", "Nicolás", "Mariana", "Daniel",
         "Laura", "Andrés", "Juliana", "Felipe", "Daniela", "Julián", "Paula", "Esteban", "Natalia", "David", "Carolina",
         "Samuel", "Luisa", "Alejandro", "Manuela", "Tomás", "Gabriela", "Kevin", "Mónica", "Brayan", "Katherine", "Cristian"]
LAST = ["Rodríguez", "Gómez", "Martínez", "López", "Hernández", "Díaz", "Pérez", "Ramírez", "Torres", "Vargas", "Castro",
        "Rojas", "Moreno", "Jiménez", "Ortiz", "Suárez", "Mendoza", "Cárdenas", "Peña", "Quintero", "Rincón", "Acosta"]
COACHES = ["Yeison Mosquera", "Katherine Lozano", "Esteban Arias"]
PARTNERS = [("Andrés Villamizar", 6000), ("Laura Gómez", 4000)]  # puntos básicos: 60 % / 40 %


def _host_is_local() -> bool:
    host = urlparse(settings.DATABASE_URL.replace("postgresql+asyncpg", "postgresql")).hostname or ""
    return host in {"localhost", "127.0.0.1", "::1"}


def _proof_png(label: str, pesos: int, seed: int) -> bytes:
    """Un 'comprobante' de Nequi sintetico y distinto en cada pago (la huella de pixeles es unica)."""
    import io

    from PIL import Image, ImageDraw

    img = Image.new("RGB", (540, 960), (250, 246, 255))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 540, 150), fill=(76, 29, 149))
    d.text((40, 60), "Envio realizado", fill=(255, 255, 255))
    d.text((40, 220), f"Valor: $ {pesos:,}".replace(",", "."), fill=(30, 20, 60))
    d.text((40, 270), f"Para: Blue House Boxing", fill=(30, 20, 60))
    d.text((40, 320), f"De: {label}", fill=(30, 20, 60))
    d.text((40, 370), f"Referencia M{seed:07d}", fill=(90, 80, 120))
    for i in range(24):  # ruido determinista para que cada imagen sea distinta
        x0, x1 = sorted((rng.randint(0, 540), rng.randint(0, 540)))
        y0, y1 = sorted((rng.randint(420, 960), rng.randint(420, 960)))
        d.rectangle((x0, y0, x1, y1), outline=(220, 210, 240))
    out = io.BytesIO()
    img.save(out, format="PNG")
    return out.getvalue()


async def _reset(db, tenant_id) -> None:
    ids = [u for (u,) in (await db.execute(select(User.id).where(User.tenant_id == tenant_id, User.email.like(f"%{DEV_DOMAIN}")))).all()]
    if not ids:
        return
    class_ids = [c for (c,) in (await db.execute(select(ClassSession.id).where(ClassSession.coach_id.in_(ids)))).all()]
    pay_ids = [p for (p,) in (await db.execute(select(Payment.id).where(Payment.payer_user_id.in_(ids)))).all()]
    await db.execute(delete(Booking).where((Booking.student_id.in_(ids)) | (Booking.class_session_id.in_(class_ids))))
    await db.execute(delete(ClassSession).where(ClassSession.id.in_(class_ids)))
    await db.execute(delete(Membership).where(Membership.student_id.in_(ids)))
    await db.execute(update(Lead).where(Lead.converted_student_id.in_(ids)).values(converted_student_id=None))
    await db.execute(delete(Payment).where(Payment.id.in_(pay_ids)))
    await db.execute(delete(Expense).where(Expense.created_by_user_id.in_(ids)))
    await db.execute(delete(AuditLog).where(AuditLog.actor_user_id.in_(ids)))
    await db.execute(delete(User).where(User.id.in_(ids)))
    await db.execute(delete(Lead).where(Lead.tenant_id == tenant_id, Lead.notes.like("[dev]%")))
    await db.execute(delete(Event).where(Event.tenant_id == tenant_id, Event.venue.like("%[dev]%")))
    await db.commit()
    print(f"Se borraron {len(ids)} usuarios de desarrollo y sus datos.")


async def seed_dev(reset: bool) -> None:
    if not _host_is_local():
        sys.exit("seed_dev solo corre contra una base LOCAL (localhost/127.0.0.1). No se hizo nada.")
    if not settings.LOCAL_STORAGE_DIR:
        sys.exit("Define LOCAL_STORAGE_DIR en backend/.env (p. ej. ./.local-proofs) para guardar los comprobantes de ejemplo.")

    async with AsyncSessionLocal() as db:
        tenant = (await db.execute(select(Tenant).where(Tenant.slug == "blue-house"))).scalar_one_or_none()
        if tenant is None:
            sys.exit("Falta el tenant: corre primero `python -m app.seed`.")
        admin = (await db.execute(select(User).where(User.tenant_id == tenant.id, User.role == UserRole.SUPERADMIN).limit(1))).scalar_one()
        if reset:
            await _reset(db, tenant.id)
        elif (await db.execute(select(User.id).where(User.tenant_id == tenant.id, User.email.like(f"%{DEV_DOMAIN}")).limit(1))).first():
            sys.exit("Ya hay datos de desarrollo. Usa --reset para recrearlos.")

        password = secrets.token_urlsafe(14)
        hashed = hash_password(password)
        plans = (await db.execute(select(MembershipPlan).where(MembershipPlan.tenant_id == tenant.id))).scalars().all()
        by_name = {p.name.split(" · ")[0]: p for p in plans}
        monthly = [by_name[n] for n in ("Golden Gloves", "Golden Gloves AM", "BETS", "Emerald Full") if n in by_name]
        bonos = [by_name[n] for n in ("4 entrenamientos", "8 entrenamientos", "12 entrenamientos") if n in by_name]
        kids = by_name.get("Kids")
        today = today_bogota()
        now = datetime.now(timezone.utc)

        def mk_user(role, name, n, extra=None):
            u = User(tenant_id=tenant.id, role=role, full_name=name, email=f"u{n}{DEV_DOMAIN}", phone_e164=f"+573005{n:06d}", hashed_password=hashed, is_active=True)
            db.add(u)
            return u

        # --- equipo
        coaches = []
        for i, name in enumerate(COACHES):
            u = mk_user(UserRole.COACH, name, 100 + i)
            await db.flush()
            db.add(CoachProfile(tenant_id=tenant.id, user_id=u.id, rate_per_class_cents=3_000_000, rate_per_student_cents=100_000,
                                occupancy_bonus_cents=5_000_000, occupancy_bonus_threshold_pct=80))
            coaches.append(u)
        for i, (name, bp) in enumerate(PARTNERS):
            u = mk_user(UserRole.PARTNER, name, 200 + i)
            await db.flush()
            db.add(PartnerProfile(tenant_id=tenant.id, user_id=u.id, equity_percentage=bp))

        # --- alumnos (42): 8 en alerta, 7 en riesgo, resto al dia
        students: list[tuple[User, StudentProfile, MembershipPlan | None, int]] = []
        names = set()
        for i in range(42):
            while True:
                name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
                if name not in names:
                    names.add(name)
                    break
            kind = "kids" if i % 9 == 0 and kids else "bono" if i % 4 == 0 else "mensual"
            plan = kids if kind == "kids" else rng.choice(bonos) if kind == "bono" else rng.choice(monthly)
            u = mk_user(UserRole.STUDENT, name, 300 + i)
            await db.flush()
            days_since = 0 if i < 27 and rng.random() < .35 else rng.randint(1, 4) if i < 27 else rng.randint(6, 10) if i < 34 else rng.randint(12, 30)
            risk = RiskLevel.GREEN if days_since <= 5 else RiskLevel.YELLOW if days_since <= 10 else RiskLevel.RED
            programs = [ProgramTrack.BOX_KIDS] if kind == "kids" else [ProgramTrack.BETS] if plan.name.startswith("BETS") else [ProgramTrack.BOX, ProgramTrack.BETS] if plan.name.startswith("Emerald") else [ProgramTrack.BOX]
            prof = StudentProfile(
                tenant_id=tenant.id, user_id=u.id, document_type="CC", document_number=str(1_000_000_000 + i * 7919),
                emergency_contact_name=f"{rng.choice(FIRST)} {rng.choice(LAST)}", emergency_contact_phone=f"+573104{i:06d}",
                classes_remaining=rng.randint(1, plan.classes_included) if plan.classes_included else 0,
                last_attendance_date=today - timedelta(days=days_since), enrolled_programs=programs, risk_level=risk,
                waiver_signed_at=now - timedelta(days=rng.randint(20, 400)),
            )
            db.add(prof)
            students.append((u, prof, plan, days_since))
        await db.flush()

        # --- membresias + pagos aprobados de los ultimos 30 dias
        paid = 0
        for i, (u, prof, plan, days_since) in enumerate(students):
            if i >= 36:  # 6 alumnos con membresia vencida
                start = today - timedelta(days=rng.randint(40, 70))
                expires = start + timedelta(days=plan.duration_days)
                status = MembershipStatus.ACTIVE
            else:
                age = rng.randint(0, 27)
                start = today - timedelta(days=age)
                expires = start + timedelta(days=plan.duration_days)
                status = MembershipStatus.ACTIVE
            pay = Payment(
                tenant_id=tenant.id, source=PaymentSource.MEMBERSHIP, method=rng.choice([PaymentMethod.NEQUI, PaymentMethod.NEQUI, PaymentMethod.DAVIPLATA, PaymentMethod.BANK_TRANSFER, PaymentMethod.CASH]),
                status=PaymentStatus.APPROVED, amount_cents=plan.price_cents, payer_user_id=u.id, membership_plan_id=plan.id,
                approved_by_user_id=admin.id, approved_at=datetime.combine(start, datetime.min.time(), tzinfo=BOGOTA) + timedelta(hours=10),
                created_by_user_id=u.id,
            )
            db.add(pay)
            await db.flush()
            pay.created_at = pay.approved_at - timedelta(hours=rng.randint(1, 20))
            db.add(Membership(tenant_id=tenant.id, student_id=u.id, plan_id=plan.id, starts_on=start, expires_on=expires, status=status, payment_id=pay.id))
            paid += 1

        # --- clases: 3 semanas atras y 2 adelante
        slots = [(6, ProgramTrack.BOX, "Boxeo Fundamentos", 15), (7, ProgramTrack.BETS, "BETS · Fuerza", 12),
                 (17, ProgramTrack.BOX, "Boxeo Técnica", 15), (18, ProgramTrack.BETS, "BETS · Resistencia", 12), (19, ProgramTrack.BOX, "Boxeo Sparring", 15)]
        sessions: list[ClassSession] = []
        for offset in range(-21, 15):
            d = today + timedelta(days=offset)
            if d.weekday() == 6:
                continue
            day_slots = [(9, ProgramTrack.BOX_KIDS, "Box Kids", 12)] if d.weekday() == 5 else slots
            for j, (hour, program, title, cap) in enumerate(day_slots):
                start = datetime(d.year, d.month, d.day, hour, 0, tzinfo=BOGOTA)
                s = ClassSession(tenant_id=tenant.id, coach_id=coaches[(offset + j) % 3].id, title=title, program=program, starts_at=start,
                                 ends_at=start + timedelta(hours=1), slot_mode=SlotMode.BAGS_ONLY, capacity_bags=cap)
                db.add(s)
                sessions.append(s)
        await db.flush()

        eligible = {BoxProgram: [s for s in students if True] for BoxProgram in ProgramTrack}
        att = 0
        for s in sessions:
            pool = [st for st in students if s.program in st[1].enrolled_programs and st[3] <= 12 + 21]
            rng.shuffle(pool)
            n = min(len(pool), max(2, int(s.capacity_bags * rng.uniform(.35, .95))))
            past = s.starts_at < now
            for (u, prof, plan, days_since) in pool[:n]:
                if past:
                    # solo asisten quienes tenian actividad ese dia segun su ultima asistencia
                    ago = (today - s.starts_at.astimezone(BOGOTA).date()).days
                    if ago < days_since:
                        continue
                    status = BookingStatus.ATTENDED if rng.random() < .88 else BookingStatus.NO_SHOW
                    db.add(Booking(tenant_id=tenant.id, class_session_id=s.id, student_id=u.id, status=status, credit_consumed=bool(plan.classes_included),
                                   checked_in_at=s.starts_at + timedelta(minutes=rng.randint(-5, 8)) if status == BookingStatus.ATTENDED else None))
                    att += status == BookingStatus.ATTENDED
                else:
                    if prof.risk_level == RiskLevel.RED:
                        continue
                    db.add(Booking(tenant_id=tenant.id, class_session_id=s.id, student_id=u.id, status=BookingStatus.CONFIRMED, credit_consumed=bool(plan.classes_included)))
        await db.flush()

        # --- pagos pendientes con comprobante real (pasan por el servicio: validan, normalizan y guardan la imagen)
        from app.services.finance import create_payment

        pend_students = [st for st in students[:40] if st[0].full_name][:5]
        for k, (u, prof, plan, _) in enumerate(pend_students):
            pesos = plan.price_cents // 100 if k != 2 else plan.price_cents // 100 - 30_000  # uno con monto distinto al plan
            await create_payment(
                db, tenant_id=tenant.id,
                body=PaymentCreate(source=PaymentSource.MEMBERSHIP, method=PaymentMethod.NEQUI, amount_cents=pesos * 100, payer_user_id=u.id, membership_plan_id=plan.id),
                file_bytes=_proof_png(u.full_name, pesos, 1000 + k), actor_user_id=u.id, actor_ip="127.0.0.1",
            )

        # --- gastos del mes
        for desc, pesos, days_ago in [("Arriendo del local", 4_200_000, 25), ("Servicios (luz, agua, internet)", 780_000, 18), ("Mantenimiento de sacos", 350_000, 12),
                                      ("Implementos: vendas y guantes", 520_000, 9), ("Publicidad en Instagram", 300_000, 5), ("Aseo", 180_000, 3)]:
            db.add(Expense(tenant_id=tenant.id, description=desc, amount_cents=pesos * 100, incurred_on=today - timedelta(days=days_ago), created_by_user_id=admin.id))

        # --- leads
        leads = [("Mariana Ortega", LeadChannel.INSTAGRAM, LeadStatus.NEW), ("Juan Pablo Ruiz", LeadChannel.WHATSAPP, LeadStatus.NEW), ("Diana Castaño", LeadChannel.WEB_FORM, LeadStatus.NEW),
                 ("Stiven Murcia", LeadChannel.REFERIDO, LeadStatus.CONTACTED), ("Lorena Páez", LeadChannel.WHATSAPP, LeadStatus.CONTACTED), ("Camilo Beltrán", LeadChannel.INSTAGRAM, LeadStatus.QUOTED),
                 ("Yurany Salcedo", LeadChannel.WALK_IN, LeadStatus.QUOTED), ("Óscar Linares", LeadChannel.WHATSAPP, LeadStatus.TRIAL_SCHEDULED), ("Tatiana Mora", LeadChannel.WEB_FORM, LeadStatus.TRIAL_SCHEDULED),
                 ("Fabián Cuesta", LeadChannel.REFERIDO, LeadStatus.WON), ("Ximena Prieto", LeadChannel.INSTAGRAM, LeadStatus.WON), ("Hernán Duarte", LeadChannel.WHATSAPP, LeadStatus.LOST)]
        for i, (name, ch, st) in enumerate(leads):
            lead = Lead(tenant_id=tenant.id, full_name=name, phone_e164=f"+573115{i:06d}", channel=ch, status=st, notes="[dev] lead de ejemplo")
            db.add(lead)
            await db.flush()
            lead.created_at = now - timedelta(days=rng.randint(0, 20), hours=rng.randint(0, 12))

        # --- eventos
        for name, venue, days, tiers in [("Velada Blue House Vol. 3", "Coliseo de Engativá [dev]", 38, [("General", 40_000, 150), ("Ringside", 90_000, 40)]),
                                         ("Sparring abierto de fin de mes", "Blue House Boxing [dev]", 11, [("Entrada libre", 0, 60)])]:
            ev = Event(tenant_id=tenant.id, name=name, venue=venue, starts_at=now + timedelta(days=days))
            db.add(ev)
            await db.flush()
            for tname, price, qty in tiers:
                db.add(EventTicketType(tenant_id=tenant.id, event_id=ev.id, name=tname, price_cents=price * 100, total_quantity=qty))

        await db.commit()

    CREDENTIALS_FILE.write_text(
        "Cuentas de desarrollo (todas con la misma clave). NO subir a git.\n"
        f"clave: {password}\n"
        f"entrenador: +573005000100 ({COACHES[0]})\nsocio: +573005000200 ({PARTNERS[0][0]})\nalumno: +573005000300\n"
    )
    CREDENTIALS_FILE.chmod(0o600)
    print(f"Datos de desarrollo creados: 3 entrenadores, 2 socios, 42 alumnos, {len(sessions)} clases, {att} asistencias, {paid} pagos aprobados, 5 pendientes con comprobante, 12 leads, 2 eventos.")
    print(f"Teléfonos y clave de prueba en {CREDENTIALS_FILE.name} (ignorado por git).")


if __name__ == "__main__":
    asyncio.run(seed_dev("--reset" in sys.argv))
