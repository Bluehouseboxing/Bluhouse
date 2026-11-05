import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.crm import Lead, Quote
from app.models.enums import LeadStatus
from app.models.membership import MembershipPlan
from app.schemas.crm import LeadCreate, QuoteCreate
from app.services.audit import write_audit_log


async def create_lead(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: LeadCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Lead:
    lead = Lead(
        tenant_id=tenant_id,
        full_name=body.full_name,
        phone_e164=body.phone_e164,
        channel=body.channel,
        notes=body.notes,
        status=LeadStatus.NEW,
    )
    db.add(lead)
    await db.flush()

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="LEAD_CREATED",
        entity_type="Lead",
        entity_id=lead.id,
    )
    await db.commit()
    return lead


async def list_leads(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    status_filter: LeadStatus | None = None,
) -> list[Lead]:
    query = select(Lead).where(Lead.tenant_id == tenant_id)
    if status_filter is not None:
        query = query.where(Lead.status == status_filter)
    query = query.order_by(Lead.created_at.desc())
    return list((await db.execute(query)).scalars().all())


async def update_lead_status(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    lead_id: uuid.UUID,
    new_status: LeadStatus,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Lead:
    lead = (
        await db.execute(
            select(Lead).where(Lead.id == lead_id, Lead.tenant_id == tenant_id).with_for_update()
        )
    ).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")

    before_status = lead.status
    lead.status = new_status

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="LEAD_STATUS_CHANGED",
        entity_type="Lead",
        entity_id=lead.id,
        before_state={"status": before_status.value},
        after_state={"status": new_status.value},
    )
    await db.commit()
    return lead


async def create_quote(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: QuoteCreate,
    actor_user_id: uuid.UUID,
    actor_ip: str | None = None,
) -> Quote:
    lead = (
        await db.execute(
            select(Lead).where(Lead.id == body.lead_id, Lead.tenant_id == tenant_id)
        )
    ).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")

    plan = (
        await db.execute(
            select(MembershipPlan).where(
                MembershipPlan.id == body.plan_id, MembershipPlan.tenant_id == tenant_id
            )
        )
    ).scalar_one_or_none()
    if plan is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plan not found")

    quote = Quote(
        tenant_id=tenant_id,
        lead_id=lead.id,
        plan_id=plan.id,
        final_price_cents=body.final_price_cents,
    )
    db.add(quote)
    await db.flush()

    if lead.status in (LeadStatus.NEW, LeadStatus.CONTACTED):
        lead.status = LeadStatus.QUOTED

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=actor_user_id,
        actor_ip=actor_ip,
        action="QUOTE_CREATED",
        entity_type="Quote",
        entity_id=quote.id,
        after_state={"final_price_cents": quote.final_price_cents},
    )
    await db.commit()
    return quote
