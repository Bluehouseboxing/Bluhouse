from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.tenant import Tenant

_tenant_cache: Tenant | None = None


async def get_current_tenant(db: AsyncSession = Depends(get_db)) -> Tenant:
    """Single-tenant today: resolves the one row in `tenants`. The day this
    becomes multi-tenant, only this function changes (e.g. resolve by
    subdomain or header) -- no endpoint touches tenant resolution directly."""

    global _tenant_cache
    if _tenant_cache is not None:
        return _tenant_cache

    tenant = (await db.execute(select(Tenant).where(Tenant.is_active.is_(True)).limit(1))).scalar_one_or_none()
    if tenant is None:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Tenant not configured")

    _tenant_cache = tenant
    return tenant
