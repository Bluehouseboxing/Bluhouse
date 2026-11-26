from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.schemas.me import CoachMe
from app.services.me import coach_me

router = APIRouter()


@router.get("/me", response_model=CoachMe)
async def get_my_coach_summary(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.COACH)),
) -> CoachMe:
    return CoachMe(**await coach_me(db, tenant_id=current_user.tenant_id, coach_id=current_user.id))
