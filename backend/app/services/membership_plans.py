import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.membership import MembershipPlan
from app.schemas.membership_plans import MembershipPlanCreate, MembershipPlanUpdate
from app.services.audit import write_audit_log


async def list_membership_plans(
    db: AsyncSession, *, tenant_id: uuid.UUID, active_only: bool = True
) -> list[MembershipPlan]:
    query = select(MembershipPlan).where(MembershipPlan.tenant_id == tenant_id)
    if active_only:
        query = query.where(MembershipPlan.is_active.is_(True))
    query = query.order_by(MembershipPlan.price_cents.asc())
    return list((await db.execute(query)).scalars().all())


async def create_membership_plan(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: MembershipPlanCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> MembershipPlan:
    plan = MembershipPlan(
        tenant_id=tenant_id,
        name=body.name,
        price_cents=body.price_cents,
        duration_days=body.duration_days,
        classes_included=body.classes_included,
    )
    db.add(plan)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="MEMBERSHIP_PLAN_CREATED",
        entity_type="MembershipPlan",
        entity_id=plan.id,
        after_state={"name": plan.name, "price_cents": plan.price_cents},
    )
    await db.commit()
    return plan


async def update_membership_plan(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    plan_id: uuid.UUID,
    body: MembershipPlanUpdate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> MembershipPlan:
    plan = (
        await db.execute(
            select(MembershipPlan)
            .where(MembershipPlan.id == plan_id, MembershipPlan.tenant_id == tenant_id)
            .with_for_update()
        )
    ).scalar_one_or_none()
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    before = {
        "name": plan.name,
        "price_cents": plan.price_cents,
        "duration_days": plan.duration_days,
        "classes_included": plan.classes_included,
        "is_active": plan.is_active,
    }

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(plan, field, value)

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="MEMBERSHIP_PLAN_UPDATED",
        entity_type="MembershipPlan",
        entity_id=plan.id,
        before_state=before,
        after_state=update_data,
    )
    await db.commit()
    return plan
