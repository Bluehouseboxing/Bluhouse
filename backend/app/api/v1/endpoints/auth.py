import base64
import io
from datetime import datetime, timedelta, timezone

import pyotp
import qrcode
from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.crypto import decrypt_secret, encrypt_secret
from app.core.deps import get_current_tenant
from app.core.rate_limit import client_ip, limiter
from app.core.security import (
    DUMMY_PASSWORD_HASH,
    CurrentUser,
    TokenType,
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_totp_secret,
    get_current_user,
    hash_password,
    set_auth_cookies,
    verify_password,
    verify_totp_step,
)
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    MeResponse,
    MfaEnableRequest,
    MfaSetupRequest,
    MfaSetupResponse,
)
from app.services.audit import write_audit_log

router = APIRouter()


def _me(user: User) -> MeResponse:
    return MeResponse(
        id=str(user.id),
        role=user.role.value,
        full_name=user.full_name,
        mfa_enabled=user.mfa_enabled,
        mfa_setup_required=user.role == UserRole.SUPERADMIN and not user.mfa_enabled,
    )


def _issue_session(response: Response, user: User) -> None:
    set_auth_cookies(
        response,
        access_token=create_access_token(user_id=user.id, tenant_id=user.tenant_id, role=user.role, token_version=user.token_version),
        refresh_token=create_refresh_token(user_id=user.id, tenant_id=user.tenant_id, role=user.role, token_version=user.token_version),
    )


@router.post("/login", response_model=MeResponse)
@limiter.limit("5/minute")
async def login(
    request: Request,
    body: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> MeResponse:
    user = (
        await db.execute(
            select(User).where(User.tenant_id == tenant.id, User.phone_e164 == body.phone_e164).with_for_update()
        )
    ).scalar_one_or_none()

    # Mismo error generico para telefono inexistente, cuenta inactiva/bloqueada o clave mala: el endpoint no
    # sirve para descubrir que numeros estan registrados.
    invalid_credentials = HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid phone or password")
    now = datetime.now(timezone.utc)

    usable = user is not None and user.is_active and not (user.locked_until and user.locked_until > now)
    # Siempre se hace UNA verificacion de argon2, exista o no la cuenta: igual tiempo de respuesta.
    password_ok = verify_password(body.password, user.hashed_password if usable else DUMMY_PASSWORD_HASH)

    async def register_failure(action: str) -> None:
        assert user is not None
        user.failed_login_count += 1
        if user.failed_login_count >= settings.LOGIN_MAX_FAILED_ATTEMPTS:
            user.locked_until = now + timedelta(minutes=settings.LOGIN_LOCK_MINUTES)
            user.failed_login_count = 0
        await write_audit_log(
            db, tenant_id=tenant.id, actor_user_id=user.id, actor_ip=client_ip(request),
            action=action, entity_type="User", entity_id=user.id,
        )
        await db.commit()

    if not (usable and password_ok):
        if usable:
            await register_failure("LOGIN_FAILED")
        raise invalid_credentials
    assert user is not None

    if user.mfa_enabled:
        if not body.totp_code:
            # Clave correcta pero falta el codigo: el cliente debe pedirlo (no cuenta como intento fallido).
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing MFA code")
        step = verify_totp_step(decrypt_secret(user.totp_secret or ""), body.totp_code)
        # Anti-replay: un codigo ya usado (o anterior al ultimo usado) no vale aunque siga dentro de su ventana.
        if step is None or (user.totp_last_step is not None and step <= user.totp_last_step):
            await register_failure("LOGIN_MFA_FAILED")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing MFA code")
        user.totp_last_step = step

    user.failed_login_count = 0
    user.locked_until = None
    _issue_session(response, user)

    await write_audit_log(
        db, tenant_id=tenant.id, actor_user_id=user.id, actor_ip=client_ip(request),
        action="LOGIN_SUCCESS", entity_type="User", entity_id=user.id,
    )
    await db.commit()
    return _me(user)


@router.post("/refresh", response_model=MeResponse)
async def refresh(
    response: Response,
    db: AsyncSession = Depends(get_db),
    bh_refresh: str | None = Cookie(default=None),
) -> MeResponse:
    if not bh_refresh:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_token(bh_refresh, expected_type=TokenType.REFRESH)
    user = (await db.execute(select(User).where(User.id == payload["sub"]))).scalar_one_or_none()
    # Una sesion revocada (cierre de sesion / cambio de clave) no se puede renovar con su refresh viejo.
    if user is None or not user.is_active or payload.get("ver", 0) != user.token_version:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    _issue_session(response, user)
    return _me(user)


@router.post("/logout")
async def logout(
    response: Response,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> dict[str, str]:
    # Cerrar sesion REVOCA de verdad: subir la version invalida tambien los tokens robados o copiados
    # (antes solo se borraban las cookies del navegador y el refresh de 30 dias seguia valiendo).
    await db.execute(update(User).where(User.id == current_user.id).values(token_version=User.token_version + 1))
    await db.commit()
    clear_auth_cookies(response)
    return {"status": "logged_out"}


@router.get("/me", response_model=MeResponse)
async def me(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> MeResponse:
    user = (await db.execute(select(User).where(User.id == current_user.id))).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return _me(user)


# --------------------------------------------------------------------------
# Cuenta propia: clave y verificacion en dos pasos
# --------------------------------------------------------------------------


@router.post("/password")
@limiter.limit("5/minute")
async def change_password(
    request: Request,
    body: ChangePasswordRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> dict[str, str]:
    user = (await db.execute(select(User).where(User.id == current_user.id).with_for_update())).scalar_one()
    if not verify_password(body.current_password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    if body.new_password == body.current_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New password must be different")

    user.hashed_password = hash_password(body.new_password)
    user.token_version += 1  # cierra el resto de sesiones (incluida la de quien la haya robado)
    await write_audit_log(
        db, tenant_id=user.tenant_id, actor_user_id=user.id, actor_ip=client_ip(request),
        action="PASSWORD_CHANGED", entity_type="User", entity_id=user.id,
    )
    await db.commit()
    _issue_session(response, user)  # esta sesion sigue abierta con la version nueva
    return {"status": "password_changed"}


@router.post("/mfa/setup", response_model=MfaSetupResponse)
@limiter.limit("5/minute")
async def mfa_setup(
    request: Request,
    body: MfaSetupRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> MfaSetupResponse:
    user = (await db.execute(select(User).where(User.id == current_user.id).with_for_update())).scalar_one()
    if user.mfa_enabled:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="MFA is already enabled")
    # Pedir la clave evita que alguien con una sesion abierta (pero sin la clave) enrole SU autenticador.
    if not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password is incorrect")

    secret = generate_totp_secret()
    user.totp_secret = encrypt_secret(secret)  # pendiente: no se exige hasta confirmarlo en /mfa/enable
    await db.commit()

    uri = pyotp.TOTP(secret).provisioning_uri(name=user.phone_e164, issuer_name="Blue House Boxing")
    buffer = io.BytesIO()
    qrcode.make(uri).save(buffer, format="PNG")
    return MfaSetupResponse(secret=secret, otpauth_uri=uri, qr_png_base64=base64.b64encode(buffer.getvalue()).decode())


@router.post("/mfa/enable")
@limiter.limit("10/minute")
async def mfa_enable(
    request: Request,
    body: MfaEnableRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> dict[str, str]:
    user = (await db.execute(select(User).where(User.id == current_user.id).with_for_update())).scalar_one()
    if user.mfa_enabled or not user.totp_secret:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Start the MFA setup first")
    step = verify_totp_step(decrypt_secret(user.totp_secret), body.code)
    if step is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid code")

    user.mfa_enabled = True
    user.totp_last_step = step
    await write_audit_log(
        db, tenant_id=user.tenant_id, actor_user_id=user.id, actor_ip=client_ip(request),
        action="MFA_ENABLED", entity_type="User", entity_id=user.id,
    )
    await db.commit()
    return {"status": "mfa_enabled"}
