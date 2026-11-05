from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.schemas.whatsapp import WhatsappStatusResponse
from app.services.whatsapp import get_whatsapp_status

router = APIRouter()


@router.get("/status", response_model=WhatsappStatusResponse)
async def get_whatsapp_status_route(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> WhatsappStatusResponse:
    status = await get_whatsapp_status(db, tenant_id=current_user.tenant_id)
    return WhatsappStatusResponse.model_validate(status)
