from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.schemas.dashboard import DashboardSummaryResponse
from app.services.dashboard import get_dashboard_summary

router = APIRouter()


@router.get("/summary", response_model=DashboardSummaryResponse)
async def get_dashboard_summary_route(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER)),
) -> DashboardSummaryResponse:
    summary = await get_dashboard_summary(db, tenant_id=current_user.tenant_id)
    return DashboardSummaryResponse.model_validate(summary)
