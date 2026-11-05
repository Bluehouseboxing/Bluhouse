import uuid

from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import get_current_tenant
from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.models.tenant import Tenant
from app.schemas.membership_plans import (
    MembershipPlanCreate,
    MembershipPlanResponse,
    MembershipPlanUpdate,
)
from app.services.membership_plans import (
    create_membership_plan,
    list_membership_plans,
    update_membership_plan,
)

router = APIRouter()


@router.get("", response_model=list[MembershipPlanResponse])
async def list_plans_route(
    db: AsyncSession = Depends(get_db),
    tenant: Tenant = Depends(get_current_tenant),
) -> list[MembershipPlanResponse]:
    # Public and unauthenticated on purpose: the signup form on the gym's
    # own website needs to show the active packages/pricing before the
    # prospect has an account.
    plans = await list_membership_plans(db, tenant_id=tenant.id, active_only=True)
    return [MembershipPlanResponse.model_validate(p) for p in plans]


@router.post("", response_model=MembershipPlanResponse)
async def create_plan_route(
    request: Request,
    body: MembershipPlanCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> MembershipPlanResponse:
    plan = await create_membership_plan(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return MembershipPlanResponse.model_validate(plan)


@router.patch("/{plan_id}", response_model=MembershipPlanResponse)
async def update_plan_route(
    request: Request,
    plan_id: uuid.UUID,
    body: MembershipPlanUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> MembershipPlanResponse:
    # Only SUPERADMIN can reach this route at all (RBAC) -- students move
    # strictly between the packages the owner defines here, never their own.
    plan = await update_membership_plan(
        db,
        tenant_id=current_user.tenant_id,
        plan_id=plan_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return MembershipPlanResponse.model_validate(plan)
