"""Auth, RBAC, signed-QR and internal-webhook security primitives.

Design constraints this module enforces:
- Access/refresh tokens live in HttpOnly+Secure+SameSite=Strict cookies,
  never in a response body or localStorage, to remove the XSS-steals-token
  attack surface entirely.
- `get_current_user` is the ONLY source of truth for "who is making this
  request" -- it reads the user id out of the validated JWT. Endpoints must
  never accept a user_id/student_id from the request body or URL for
  "which record is mine" checks (that is the IDOR hole in section A of the
  spec); they filter by `current_user.id` instead.
- Event-ticket QR payloads are `<uuid>.<hmac-hex>`, not a sequential id, so
  a leaked or guessed ticket number can't be forged into a valid signature.
"""

import hmac
import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from enum import Enum

import jwt
from fastapi import Cookie, Depends, Header, HTTPException, Response, status
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import get_db
from app.models.enums import UserRole
from app.models.user import User

pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")

ACCESS_TOKEN_COOKIE = "bh_access"
REFRESH_TOKEN_COOKIE = "bh_refresh"


# --------------------------------------------------------------------------
# Password hashing
# --------------------------------------------------------------------------

def hash_password(plain_password: str) -> str:
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


# --------------------------------------------------------------------------
# JWT issuance
# --------------------------------------------------------------------------

class TokenType(str, Enum):
    ACCESS = "access"
    REFRESH = "refresh"


def _create_token(
    *, user_id: uuid.UUID, tenant_id: uuid.UUID, role: UserRole, token_type: TokenType, expires_delta: timedelta
) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "tenant_id": str(tenant_id),
        "role": role.value,
        "type": token_type.value,
        "jti": secrets.token_hex(16),
        "iat": now,
        "exp": now + expires_delta,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_access_token(*, user_id: uuid.UUID, tenant_id: uuid.UUID, role: UserRole) -> str:
    return _create_token(
        user_id=user_id,
        tenant_id=tenant_id,
        role=role,
        token_type=TokenType.ACCESS,
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )


def create_refresh_token(*, user_id: uuid.UUID, tenant_id: uuid.UUID, role: UserRole) -> str:
    return _create_token(
        user_id=user_id,
        tenant_id=tenant_id,
        role=role,
        token_type=TokenType.REFRESH,
        expires_delta=timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )


def decode_token(token: str, *, expected_type: TokenType) -> dict:
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    if payload.get("type") != expected_type.value:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type")
    return payload


def set_auth_cookies(response: Response, *, access_token: str, refresh_token: str) -> None:
    common = dict(
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="strict",
        domain=settings.COOKIE_DOMAIN,
        path="/",
    )
    response.set_cookie(
        ACCESS_TOKEN_COOKIE,
        access_token,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        **common,
    )
    response.set_cookie(
        REFRESH_TOKEN_COOKIE,
        refresh_token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        **common,
    )


def clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(ACCESS_TOKEN_COOKIE, path="/", domain=settings.COOKIE_DOMAIN)
    response.delete_cookie(REFRESH_TOKEN_COOKIE, path="/", domain=settings.COOKIE_DOMAIN)


# --------------------------------------------------------------------------
# Current-user dependency + RBAC
# --------------------------------------------------------------------------

@dataclass(frozen=True)
class CurrentUser:
    id: uuid.UUID
    tenant_id: uuid.UUID
    role: UserRole


async def get_current_user(
    bh_access: str | None = Cookie(default=None),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    if not bh_access:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_token(bh_access, expected_type=TokenType.ACCESS)
    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    # El token solo identifica; la fuente de verdad del rol, del tenant y de si la cuenta sigue
    # activa es la base de datos. Así una cuenta desactivada o con rol cambiado pierde acceso de
    # inmediato, sin esperar a que venza el token (antes: hasta 20 min con el rol viejo).
    row = (
        await db.execute(select(User.tenant_id, User.role, User.is_active).where(User.id == user_id))
    ).one_or_none()
    if row is None or not row.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    return CurrentUser(id=user_id, tenant_id=row.tenant_id, role=row.role)


def require_roles(*allowed_roles: UserRole):
    """Dependency factory: `Depends(require_roles(UserRole.SUPERADMIN))`.

    Keeps authorization declarative on the route signature instead of an
    `if` buried in the handler body, so every endpoint's access policy is
    visible at a glance during review.
    """

    def _dependency(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.role not in allowed_roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return current_user

    return _dependency


# --------------------------------------------------------------------------
# TOTP (MFA for elevated roles)
# --------------------------------------------------------------------------

def generate_totp_secret() -> str:
    import pyotp

    return pyotp.random_base32()


def verify_totp_code(secret: str, code: str) -> bool:
    import pyotp

    return pyotp.TOTP(secret).verify(code, valid_window=1)


# --------------------------------------------------------------------------
# Signed QR payloads for event tickets / student passes
# --------------------------------------------------------------------------

def _sign(message: str) -> str:
    return hmac.new(settings.SECRET_KEY.encode(), message.encode(), "sha256").hexdigest()


def issue_qr_payload(token: uuid.UUID) -> str:
    """Returns `<uuid>.<hmac-hex>` to embed in the QR code image."""

    token_str = str(token)
    return f"{token_str}.{_sign(token_str)}"


def verify_qr_payload(payload: str) -> uuid.UUID | None:
    """Returns the token if the signature checks out, else None. Callers
    must still check the row's status atomically (see EventTicket scan
    endpoint) -- this only proves the QR wasn't forged or edited."""

    try:
        token_str, signature = payload.rsplit(".", 1)
        token = uuid.UUID(token_str)
    except (ValueError, AttributeError):
        return None

    if not hmac.compare_digest(_sign(token_str), signature):
        return None
    return token


# --------------------------------------------------------------------------
# Internal webhook secret (FastAPI <-> whatsapp-engine)
# --------------------------------------------------------------------------

def verify_internal_webhook_secret(provided_secret: str | None) -> bool:
    if not provided_secret:
        return False
    return hmac.compare_digest(provided_secret, settings.WHATSAPP_INTERNAL_WEBHOOK_SECRET)


def require_internal_webhook_secret(
    x_internal_webhook_secret: str | None = Header(default=None, alias="X-Internal-Webhook-Secret"),
) -> None:
    """Use as a route dependency on the FastAPI side of the WhatsApp
    bridge. whatsapp-engine is not reachable from the public internet, but
    this is the second lock: even a request that reaches the private
    network must present the shared secret via `hmac.compare_digest`
    (constant-time, no timing side-channel)."""

    if not verify_internal_webhook_secret(x_internal_webhook_secret):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid webhook secret")
