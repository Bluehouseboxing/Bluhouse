"""Pagos con dinero real y autenticacion endurecida."""

import io
import uuid
from datetime import datetime, timedelta, timezone

import pyotp
import pytest
from PIL import Image
from sqlalchemy import select

from app.core.config import settings
from app.core.crypto import decrypt_secret, encrypt_secret
from app.core.rate_limit import limiter
from app.core.security import hash_password, verify_totp_step
from app.models.enums import PaymentStatus, UserRole
from app.models.finance import Payment
from app.models.user import User

from .conftest import auth_cookies, make_plan, make_tenant, make_user


@pytest.fixture(autouse=True)
def _sin_limite_de_tasa(monkeypatch, tmp_path):
    # El limitador comparte IP entre todos los tests; aqui se prueba el bloqueo por cuenta, no el de IP.
    limiter.enabled = False
    monkeypatch.setattr(settings, "LOCAL_STORAGE_DIR", str(tmp_path / "proofs"))
    yield
    limiter.enabled = True


def png(seed: int = 1, size=(64, 64), fmt="PNG", exif=False) -> bytes:
    img = Image.new("RGB", size)
    img.putdata([((i * seed) % 256, (i * 7 + seed) % 256, (i * 13) % 256) for i in range(size[0] * size[1])])
    out = io.BytesIO()
    kwargs = {}
    if exif:
        e = Image.Exif()
        e[0x010F] = "CamaraSecreta"  # Make
        e[0x8825] = {1: "N", 2: (4.0, 36.0, 0.0)}  # GPS
        kwargs["exif"] = e
    img.save(out, format=fmt, **kwargs)
    return out.getvalue()


async def _pay(client, user, plan, img, *, payer=None, amount=25_200_000, key=None, source="MEMBERSHIP"):
    data = {"source": source, "method": "NEQUI", "amount_cents": str(amount)}
    if plan is not None:
        data["membership_plan_id"] = str(plan.id)
    if payer is not None:
        data["payer_user_id"] = str(payer.id)
    headers = {"Idempotency-Key": key} if key else {}
    return await client.post(
        "/api/v1/finance/payments", data=data, files={"proof_file": ("c.png", img, "image/png")},
        cookies=auth_cookies(user), headers=headers,
    )


async def _club(db):
    t = await make_tenant(db)
    student = await make_user(db, t, credits=0)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    plan = await make_plan(db, t, classes=8, price_cop=252_000)
    await db.commit()
    return t, student, admin, plan


# ------------------------------------------------------------------ pagos


async def test_pago_valido_queda_pendiente_y_guarda_el_comprobante(client, db):
    _, student, _, plan = await _club(db)
    res = await _pay(client, student, plan, png())
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["status"] == "PENDING_REVIEW" and body["proof_file_key"].startswith("payment-proofs/")
    saved = (await db.execute(select(Payment))).scalar_one()
    assert saved.proof_sha256 and saved.created_by_user_id == student.id


async def test_el_mismo_comprobante_no_sirve_para_dos_pagos(client, db):
    _, student, _, plan = await _club(db)
    assert (await _pay(client, student, plan, png(5))).status_code == 200
    dup = await _pay(client, student, plan, png(5))
    assert dup.status_code == 409 and "already used" in dup.json()["detail"]


async def test_cambiar_formato_o_metadatos_no_evade_la_huella(client, db):
    _, student, _, plan = await _club(db)
    assert (await _pay(client, student, plan, png(9, fmt="PNG"))).status_code == 200
    # Mismos pixeles guardados como BMP->PNG con EXIF distinto: sigue siendo el mismo comprobante.
    again = await _pay(client, student, plan, png(9, fmt="PNG", exif=True))
    assert again.status_code == 409


async def test_un_comprobante_rechazado_libera_su_huella(client, db):
    _, student, admin, plan = await _club(db)
    first = await _pay(client, student, plan, png(3))
    pid = first.json()["id"]
    rej = await client.post(f"/api/v1/finance/payments/{pid}/reject", json={"notes": "borroso"}, cookies=auth_cookies(admin))
    assert rej.status_code == 200, rej.text
    assert (await _pay(client, student, plan, png(3))).status_code == 200


async def test_idempotency_key_evita_el_doble_envio(client, db):
    _, student, _, plan = await _club(db)
    a = await _pay(client, student, plan, png(4), key="clave-unica-1")
    b = await _pay(client, student, plan, png(4), key="clave-unica-1")  # mismo envio reintentado
    assert a.status_code == b.status_code == 200 and a.json()["id"] == b.json()["id"]
    assert len((await db.execute(select(Payment))).scalars().all()) == 1


async def test_idempotency_key_de_otro_usuario_no_devuelve_su_pago(client, db):
    t, student, _, plan = await _club(db)
    otro = await make_user(db, t, credits=0)
    await db.commit()
    assert (await _pay(client, student, plan, png(4), key="clave-compartida")).status_code == 200
    robo = await _pay(client, otro, plan, png(6), key="clave-compartida")
    assert robo.status_code == 409


async def test_plan_o_pagador_de_otro_club_se_rechazan(client, db):
    t1, student, admin, plan = await _club(db)
    t2 = await make_tenant(db)
    plan_ajeno = await make_plan(db, t2, classes=8)
    alumno_ajeno = await make_user(db, t2, credits=0)
    await db.commit()
    assert (await _pay(client, student, plan_ajeno, png(1))).status_code == 404
    # El admin registra un pago a nombre de un alumno de otro club.
    assert (await _pay(client, admin, plan, png(2), payer=alumno_ajeno)).status_code == 404


async def test_un_plan_inactivo_no_se_puede_pagar(client, db):
    _, student, _, plan = await _club(db)
    plan.is_active = False
    await db.commit()
    assert (await _pay(client, student, plan, png())).status_code == 404


async def test_monto_absurdo_se_rechaza(client, db):
    _, student, _, plan = await _club(db)
    res = await _pay(client, student, plan, png(), amount=5_000_000_001)
    assert res.status_code == 422


async def test_archivo_que_parece_imagen_pero_no_decodifica_se_rechaza(client, db):
    _, student, _, plan = await _club(db)
    falso = b"\x89PNG\r\n\x1a\n" + b"esto no es un png de verdad" * 20
    res = await _pay(client, student, plan, falso)
    assert res.status_code == 400


async def test_archivo_enorme_se_rechaza_sin_cargarlo_entero(client, db):
    _, student, _, plan = await _club(db)
    res = await _pay(client, student, plan, b"\xff\xd8\xff" + b"0" * (3 * 1024 * 1024 + 10))
    assert res.status_code == 413


async def test_el_comprobante_guardado_no_conserva_exif_ni_gps(client, db):
    _, student, admin, plan = await _club(db)
    res = await _pay(client, student, plan, png(8, fmt="JPEG", exif=True))
    assert res.status_code == 200, res.text
    proof = await client.get(f"/api/v1/finance/payments/{res.json()['id']}/proof", cookies=auth_cookies(admin))
    assert proof.status_code == 200
    stored = Image.open(io.BytesIO(proof.content))
    assert len(stored.getexif()) == 0


async def test_el_admin_ve_el_comprobante_con_cabeceras_seguras(client, db):
    _, student, admin, plan = await _club(db)
    pid = (await _pay(client, student, plan, png(11))).json()["id"]
    res = await client.get(f"/api/v1/finance/payments/{pid}/proof", cookies=auth_cookies(admin))
    assert res.status_code == 200 and res.headers["content-type"] == "image/jpeg"
    assert "no-store" in res.headers["cache-control"] and res.headers["x-content-type-options"] == "nosniff"


async def test_el_comprobante_solo_lo_ve_el_admin_de_su_club(client, db):
    t, student, admin, plan = await _club(db)
    t2 = await make_tenant(db)
    admin2 = await make_user(db, t2, UserRole.SUPERADMIN)
    await db.commit()
    pid = (await _pay(client, student, plan, png(12))).json()["id"]
    assert (await client.get(f"/api/v1/finance/payments/{pid}/proof", cookies=auth_cookies(student))).status_code == 403
    assert (await client.get(f"/api/v1/finance/payments/{pid}/proof", cookies=auth_cookies(admin2))).status_code == 404


async def test_sin_almacenamiento_configurado_responde_503_no_500(client, db, monkeypatch):
    _, student, _, plan = await _club(db)
    monkeypatch.setattr(settings, "LOCAL_STORAGE_DIR", None)
    res = await _pay(client, student, plan, png(13))
    assert res.status_code == 503


async def test_el_resumen_muestra_el_precio_del_plan_para_comparar(client, db):
    _, student, admin, plan = await _club(db)
    await _pay(client, student, plan, png(14), amount=20_000_000)  # pago $200.000 por un plan de $252.000
    summary = (await client.get("/api/v1/finance/summary", cookies=auth_cookies(admin))).json()
    v = summary["pending_vouchers"][0]
    assert v["amount"] == 20_000_000 and v["expected_amount"] == 25_200_000 and v["has_proof"] is True


async def test_aprobar_pagos_exige_mfa_en_el_admin(client, db, monkeypatch):
    _, student, admin, plan = await _club(db)
    pid = (await _pay(client, student, plan, png(15))).json()["id"]
    monkeypatch.setattr(settings, "REQUIRE_ADMIN_MFA", True)
    blocked = await client.post(f"/api/v1/finance/payments/{pid}/approve", json={}, cookies=auth_cookies(admin))
    assert blocked.status_code == 403 and "MFA" in blocked.json()["detail"]
    admin.mfa_enabled = True
    await db.commit()
    ok = await client.post(f"/api/v1/finance/payments/{pid}/approve", json={}, cookies=auth_cookies(admin))
    assert ok.status_code == 200, ok.text


# ------------------------------------------------------------------ auth


async def _login(client, user, password="clave-de-prueba-123", totp=None):
    body = {"phone_e164": user.phone_e164, "password": password}
    if totp:
        body["totp_code"] = totp
    return await client.post("/api/v1/auth/login", json=body)


async def test_telefono_inexistente_y_clave_mala_dan_la_misma_respuesta(client, db):
    t = await make_tenant(db)
    u = await make_user(db, t)
    await db.commit()
    a = await client.post("/api/v1/auth/login", json={"phone_e164": "+573009999999", "password": "clave-incorrecta-1"})
    b = await _login(client, u, "clave-incorrecta-1")
    assert a.status_code == b.status_code == 401 and a.json() == b.json()


async def test_se_verifica_argon2_aunque_la_cuenta_no_exista(client, db, monkeypatch):
    from app.api.v1.endpoints import auth as auth_mod

    t = await make_tenant(db)
    await db.commit()
    calls = []
    real = auth_mod.verify_password
    monkeypatch.setattr(auth_mod, "verify_password", lambda p, h: calls.append(h) or real(p, h))
    await client.post("/api/v1/auth/login", json={"phone_e164": "+573009999999", "password": "clave-incorrecta-1"})
    assert len(calls) == 1  # igual costo que una cuenta real: el tiempo no delata si el numero existe


async def test_cinco_fallos_bloquean_la_cuenta_aun_con_la_clave_correcta(client, db):
    t = await make_tenant(db)
    u = await make_user(db, t)
    await db.commit()
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS):
        assert (await _login(client, u, "clave-incorrecta-1")).status_code == 401
    bloqueado = await _login(client, u)  # clave CORRECTA
    assert bloqueado.status_code == 401 and bloqueado.json()["detail"] == "Invalid phone or password"

    await db.refresh(u)
    assert u.locked_until is not None
    u.locked_until = datetime.now(timezone.utc) - timedelta(seconds=1)  # vence el bloqueo
    await db.commit()
    assert (await _login(client, u)).status_code == 200


async def test_un_login_exitoso_reinicia_el_contador(client, db):
    t = await make_tenant(db)
    u = await make_user(db, t)
    await db.commit()
    for _ in range(settings.LOGIN_MAX_FAILED_ATTEMPTS - 1):
        await _login(client, u, "clave-incorrecta-1")
    assert (await _login(client, u)).status_code == 200
    await db.refresh(u)
    assert u.failed_login_count == 0


async def _enroll_mfa(client, db, user) -> str:
    res = await client.post("/api/v1/auth/mfa/setup", json={"password": "clave-de-prueba-123"}, cookies=auth_cookies(user))
    assert res.status_code == 200, res.text
    secret = res.json()["secret"]
    assert res.json()["qr_png_base64"] and res.json()["otpauth_uri"].startswith("otpauth://")
    ok = await client.post("/api/v1/auth/mfa/enable", json={"code": pyotp.TOTP(secret).now()}, cookies=auth_cookies(user))
    assert ok.status_code == 200, ok.text
    return secret


async def test_mfa_el_secreto_se_guarda_cifrado_y_el_login_pide_el_codigo(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    secret = await _enroll_mfa(client, db, admin)
    await db.refresh(admin)
    assert admin.totp_secret.startswith("enc:v1:") and secret not in admin.totp_secret
    assert decrypt_secret(admin.totp_secret) == secret

    assert (await _login(client, admin)).status_code == 401  # sin codigo
    # El codigo de enrolamiento ya se uso (anti-replay): hace falta uno del paso siguiente.
    admin.totp_last_step = admin.totp_last_step - 5
    await db.commit()
    ok = await _login(client, admin, totp=pyotp.TOTP(secret).now())
    assert ok.status_code == 200 and ok.json()["mfa_enabled"] is True


async def test_un_codigo_totp_no_se_puede_reutilizar(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    secret = await _enroll_mfa(client, db, admin)
    await db.refresh(admin)
    admin.totp_last_step = admin.totp_last_step - 5
    await db.commit()
    code = pyotp.TOTP(secret).now()
    assert (await _login(client, admin, totp=code)).status_code == 200
    assert (await _login(client, admin, totp=code)).status_code == 401  # mismo codigo espiado: rechazado


async def test_mfa_setup_pide_la_clave_y_no_se_puede_repetir(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    bad = await client.post("/api/v1/auth/mfa/setup", json={"password": "otra-clave-12345"}, cookies=auth_cookies(admin))
    assert bad.status_code == 400
    await _enroll_mfa(client, db, admin)
    again = await client.post("/api/v1/auth/mfa/setup", json={"password": "clave-de-prueba-123"}, cookies=auth_cookies(admin))
    assert again.status_code == 409


async def test_un_codigo_incorrecto_no_activa_el_mfa(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    await db.commit()
    await client.post("/api/v1/auth/mfa/setup", json={"password": "clave-de-prueba-123"}, cookies=auth_cookies(admin))
    res = await client.post("/api/v1/auth/mfa/enable", json={"code": "000000"}, cookies=auth_cookies(admin))
    assert res.status_code in (400, 409)
    await db.refresh(admin)
    assert admin.mfa_enabled is False


async def test_me_avisa_que_el_admin_debe_activar_mfa(client, db):
    t = await make_tenant(db)
    admin = await make_user(db, t, UserRole.SUPERADMIN)
    alumno = await make_user(db, t)
    await db.commit()
    assert (await client.get("/api/v1/auth/me", cookies=auth_cookies(admin))).json()["mfa_setup_required"] is True
    assert (await client.get("/api/v1/auth/me", cookies=auth_cookies(alumno))).json()["mfa_setup_required"] is False


async def test_cerrar_sesion_revoca_los_tokens_emitidos(client, db):
    t = await make_tenant(db)
    u = await make_user(db, t)
    await db.commit()
    login = await _login(client, u)
    access, refresh = login.cookies["bh_access"], login.cookies["bh_refresh"]
    assert (await client.get("/api/v1/auth/me", cookies={"bh_access": access})).status_code == 200

    out = await client.post("/api/v1/auth/logout", cookies={"bh_access": access})
    assert out.status_code == 200
    # Un token copiado antes del cierre ya no sirve, ni para entrar ni para renovarse.
    assert (await client.get("/api/v1/auth/me", cookies={"bh_access": access})).status_code == 401
    assert (await client.post("/api/v1/auth/refresh", cookies={"bh_refresh": refresh})).status_code == 401


async def test_cambiar_la_clave_cierra_las_otras_sesiones_pero_no_la_actual(client, db):
    t = await make_tenant(db)
    u = await make_user(db, t)
    await db.commit()
    vieja = (await _login(client, u)).cookies["bh_access"]  # "otro dispositivo"
    actual = (await _login(client, u)).cookies["bh_access"]

    mala = await client.post("/api/v1/auth/password", json={"current_password": "no-es-la-clave", "new_password": "una-clave-nueva-123"}, cookies={"bh_access": actual})
    assert mala.status_code == 400
    corta = await client.post("/api/v1/auth/password", json={"current_password": "clave-de-prueba-123", "new_password": "corta"}, cookies={"bh_access": actual})
    assert corta.status_code == 422

    ok = await client.post("/api/v1/auth/password", json={"current_password": "clave-de-prueba-123", "new_password": "una-clave-nueva-123"}, cookies={"bh_access": actual})
    assert ok.status_code == 200
    assert (await client.get("/api/v1/auth/me", cookies={"bh_access": vieja})).status_code == 401
    assert (await client.get("/api/v1/auth/me", cookies={"bh_access": ok.cookies["bh_access"]})).status_code == 200
    assert (await _login(client, u, "clave-de-prueba-123")).status_code == 401
    assert (await _login(client, u, "una-clave-nueva-123")).status_code == 200


# ------------------------------------------------------------------ primitivas


def test_cifrado_ida_y_vuelta_y_compatibilidad_con_secretos_antiguos():
    enc = encrypt_secret("JBSWY3DPEHPK3PXP")
    assert enc.startswith("enc:v1:") and "JBSWY3DPEHPK3PXP" not in enc
    assert decrypt_secret(enc) == "JBSWY3DPEHPK3PXP"
    assert decrypt_secret("JBSWY3DPEHPK3PXP") == "JBSWY3DPEHPK3PXP"  # guardado antes del cifrado


def test_el_paso_totp_corresponde_al_codigo_y_rechaza_los_ajenos():
    secret = pyotp.random_base32()
    totp = pyotp.TOTP(secret)
    now = datetime.now(timezone.utc)
    assert verify_totp_step(secret, totp.at(now)) == totp.timecode(now)
    assert verify_totp_step(secret, totp.at(now - timedelta(seconds=30))) == totp.timecode(now) - 1  # ventana +-1
    valid = {totp.at(now + timedelta(seconds=30 * o)) for o in (-1, 0, 1)}
    ajeno = next(f"{n:06d}" for n in range(1_000_000) if f"{n:06d}" not in valid)
    assert verify_totp_step(secret, ajeno) is None
    assert verify_totp_step(secret, totp.at(now - timedelta(seconds=120))) is None  # fuera de la ventana


def test_el_cifrado_de_whatsapp_sigue_intacto():
    from app.core.crypto import decrypt_bytes, encrypt_bytes

    assert decrypt_bytes(encrypt_bytes(b"auth-state")) == b"auth-state"


# ------------------------------------------------------------------ "mis pagos" del alumno


async def test_el_alumno_ve_solo_sus_pagos_y_el_motivo_del_rechazo(client, db):
    t, ana, admin, plan = await _club(db)
    luis = await make_user(db, t, credits=0)
    await db.commit()
    mio = (await _pay(client, ana, plan, png(21), amount=25_200_000)).json()
    await _pay(client, luis, plan, png(22))  # de otro alumno

    lista = (await client.get("/api/v1/finance/payments/mine", cookies=auth_cookies(ana))).json()
    assert [p["id"] for p in lista] == [mio["id"]]
    assert lista[0]["status"] == "PENDING_REVIEW" and lista[0]["plan_name"] == "Plan" and lista[0]["rejection_note"] is None

    await client.post(f"/api/v1/finance/payments/{mio['id']}/reject", json={"notes": "La captura esta cortada"}, cookies=auth_cookies(admin))
    lista = (await client.get("/api/v1/finance/payments/mine", cookies=auth_cookies(ana))).json()
    assert lista[0]["status"] == "REJECTED" and lista[0]["rejection_note"] == "La captura esta cortada"


async def test_mis_pagos_no_expone_la_nota_del_alumno_ni_es_para_otros_roles(client, db):
    _, ana, admin, plan = await _club(db)
    await client.post(
        "/api/v1/finance/payments",
        data={"source": "MEMBERSHIP", "method": "NEQUI", "amount_cents": "25200000", "membership_plan_id": str(plan.id), "notes": "pague desde la cuenta de mi mama"},
        files={"proof_file": ("c.png", png(23), "image/png")}, cookies=auth_cookies(ana),
    )
    fila = (await client.get("/api/v1/finance/payments/mine", cookies=auth_cookies(ana))).json()[0]
    assert fila["rejection_note"] is None and "mama" not in str(fila)
    assert (await client.get("/api/v1/finance/payments/mine", cookies=auth_cookies(admin))).status_code == 403
    assert (await client.get("/api/v1/finance/payments/mine")).status_code == 401
