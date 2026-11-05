from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import CurrentUser, UserRole, require_roles
from app.db.session import get_db
from app.schemas.audit import AuditLogResponse
from app.services.audit import list_audit_logs

router = APIRouter()


@router.get("", response_model=list[AuditLogResponse])
async def get_audit_logs(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_roles(UserRole.SUPERADMIN)),
) -> list[AuditLogResponse]:
    logs = await list_audit_logs(db, tenant_id=current_user.tenant_id)
    return [AuditLogResponse.model_validate(log) for log in logs]
