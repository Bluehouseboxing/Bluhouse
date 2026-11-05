import uuid

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.models.enums import LeadStatus
from app.schemas.crm import (
    LeadCreate,
    LeadResponse,
    LeadStatusUpdate,
    QuoteCreate,
    QuoteResponse,
)
from app.services.crm import create_lead, create_quote, list_leads, update_lead_status

router = APIRouter()


@router.get("/leads", response_model=list[LeadResponse])
async def get_leads(
    status_filter: LeadStatus | None = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER, UserRole.COACH)),
) -> list[LeadResponse]:
    leads = await list_leads(db, tenant_id=current_user.tenant_id, status_filter=status_filter)
    return [LeadResponse.model_validate(lead) for lead in leads]


@router.post("/leads", response_model=LeadResponse)
async def post_lead(
    request: Request,
    body: LeadCreate,
    db: AsyncSession = Depends(get_db),
    # COACHes run into new leads on the floor (walk-ins, referrals) more
    # than anyone, so they can log them manually too -- only status changes
    # and quotes are restricted to SUPERADMIN/PARTNER below.
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER, UserRole.COACH)),
) -> LeadResponse:
    lead = await create_lead(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return LeadResponse.model_validate(lead)


@router.patch("/leads/{lead_id}/status", response_model=LeadResponse)
async def patch_lead_status(
    request: Request,
    lead_id: uuid.UUID,
    body: LeadStatusUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> LeadResponse:
    lead = await update_lead_status(
        db,
        tenant_id=current_user.tenant_id,
        lead_id=lead_id,
        new_status=body.status,
        actor_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return LeadResponse.model_validate(lead)


@router.post("/quotes", response_model=QuoteResponse)
async def post_quote(
    request: Request,
    body: QuoteCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> QuoteResponse:
    quote = await create_quote(
        db,
        tenant_id=current_user.tenant_id,
        body=body,
        actor_user_id=current_user.id,
        actor_ip=request.client.host if request.client else None,
    )
    return QuoteResponse.model_validate(quote)
