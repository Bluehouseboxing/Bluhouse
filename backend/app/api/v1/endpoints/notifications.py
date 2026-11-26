from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, get_current_user
from app.db.session import get_db
from app.schemas.notifications import NotificationItem
from app.services.notifications import list_notifications

router = APIRouter()


@router.get("", response_model=list[NotificationItem])
async def get_notifications(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(get_current_user),
) -> list[NotificationItem]:
    rows = await list_notifications(db, tenant_id=current_user.tenant_id, user_id=current_user.id, role=current_user.role)
    return [NotificationItem(**row) for row in rows]
