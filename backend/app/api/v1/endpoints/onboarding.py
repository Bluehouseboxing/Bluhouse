from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rate_limit import client_ip
from app.core.deps import get_current_tenant
from app.core.rate_limit import limiter
from app.db.session import get_db
from app.models.tenant import Tenant
from app.schemas.onboarding import OnboardingRequest, OnboardingResponse
from app.services.onboarding import onboard_student

router = APIRouter()


@router.post("", response_model=OnboardingResponse)
@limiter.limit("5/minute")
async def registro(
    request: Request,
    body: OnboardingRequest,
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> OnboardingResponse:
    # Public, unauthenticated endpoint -- aggressive per-IP throttling
    # because it's the obvious spam/DoS target (anyone can POST here).
    user = await onboard_student(
        db,
        tenant_id=tenant.id,
        body=body,
        actor_ip=client_ip(request),
    )
    return OnboardingResponse(id=str(user.id), role=user.role.value, full_name=user.full_name)
