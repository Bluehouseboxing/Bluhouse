from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.schemas.me import StudentMe
from app.schemas.students import StudentResponse
from app.services.me import student_me
from app.services.students import list_students

router = APIRouter()


@router.get("", response_model=list[StudentResponse])
async def get_students(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN, UserRole.PARTNER, UserRole.COACH)),
) -> list[StudentResponse]:
    students = await list_students(db, tenant_id=current_user.tenant_id)
    return [StudentResponse.model_validate(student) for student in students]


@router.get("/me", response_model=StudentMe)
async def get_my_student_summary(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.STUDENT)),
) -> StudentMe:
    return StudentMe(**await student_me(db, tenant_id=current_user.tenant_id, user_id=current_user.id))
