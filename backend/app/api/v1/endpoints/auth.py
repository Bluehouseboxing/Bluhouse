from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip
from app.core.deps import get_current_tenant
from app.core.rate_limit import limiter
from app.core.security import (
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    set_auth_cookies,
    verify_password,
    verify_totp_code,
    CurrentUser,
    TokenType,
)
from app.db.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.auth import LoginRequest, MeResponse
from app.services.audit import write_audit_log

router = APIRouter()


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
            select(User).where(User.tenant_id == tenant.id, User.phone_e164 == body.phone_e164)
        )
    ).scalar_one_or_none()

    # Same generic error whether the phone doesn't exist or the password is
    # wrong, so the endpoint can't be used to enumerate registered numbers.
    invalid_credentials = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid phone or password"
    )

    if user is None or not user.is_active or not verify_password(body.password, user.hashed_password):
        raise invalid_credentials

    if user.mfa_enabled:
        if not body.totp_code or not verify_totp_code(user.totp_secret or "", body.totp_code):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing MFA code")

    access_token = create_access_token(user_id=user.id, tenant_id=tenant.id, role=user.role)
    refresh_token = create_refresh_token(user_id=user.id, tenant_id=tenant.id, role=user.role)
    set_auth_cookies(response, access_token=access_token, refresh_token=refresh_token)

    await write_audit_log(
        db,
        tenant_id=tenant.id,
        actor_user_id=user.id,
        actor_ip=client_ip(request),
        action="LOGIN_SUCCESS",
        entity_type="User",
        entity_id=user.id,
    )
    await db.commit()

    return MeResponse(id=str(user.id), role=user.role.value, full_name=user.full_name)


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
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    # Rotation: every refresh issues a brand new access + refresh pair, so
    # a stolen refresh token that gets used once is harder to replay
    # silently alongside the legitimate client.
    access_token = create_access_token(user_id=user.id, tenant_id=user.tenant_id, role=user.role)
    new_refresh_token = create_refresh_token(user_id=user.id, tenant_id=user.tenant_id, role=user.role)
    set_auth_cookies(response, access_token=access_token, refresh_token=new_refresh_token)

    return MeResponse(id=str(user.id), role=user.role.value, full_name=user.full_name)


@router.post("/logout")
async def logout(response: Response, current_user: CurrentUser = Depends(get_current_user)) -> dict[str, str]:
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
    return MeResponse(id=str(user.id), role=user.role.value, full_name=user.full_name)
