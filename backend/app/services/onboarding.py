import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import UserRole, hash_password
from app.models.crm import Lead, Quote
from app.models.enums import LeadChannel, LeadStatus, RiskLevel
from app.models.membership import MembershipPlan
from app.models.user import StudentProfile, User
from app.schemas.onboarding import OnboardingRequest
from app.services.audit import write_audit_log


async def onboard_student(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    body: OnboardingRequest,
    actor_ip: str | None = None,
) -> User:
    """Public self-registration. role is hardcoded to STUDENT below -- it
    is never read from the request body, so this endpoint can't be used to
    mint a SUPERADMIN/PARTNER/COACH account."""

    existing = (
        await db.execute(
            select(User).where(User.tenant_id == tenant_id, User.phone_e164 == body.phone_e164)
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Phone already registered")

    now = datetime.now(timezone.utc)

    user = User(
        tenant_id=tenant_id,
        role=UserRole.STUDENT,
        full_name=body.full_name,
        email=body.email,
        phone_e164=body.phone_e164,
        hashed_password=hash_password(body.password),
    )
    db.add(user)
    await db.flush()

    student_profile = StudentProfile(
        tenant_id=tenant_id,
        user_id=user.id,
        document_type=body.document_type,
        document_number=body.document_number,
        birth_date=body.birth_date,
        medical_conditions=body.medical_conditions,
        injuries=body.injuries,
        emergency_contact_name=body.emergency_contact_name,
        emergency_contact_phone=body.emergency_contact_phone,
        waiver_signed_at=now if body.waiver_accepted else None,
        classes_remaining=0,
        risk_level=RiskLevel.GREEN,
        whatsapp_activated=body.activate_whatsapp,
    )
    db.add(student_profile)

    # The web form counts as the student having initiated contact, so this
    # closes the loop as a WON lead instead of leaving a dangling NEW one
    # for staff to triage manually.
    lead = Lead(
        tenant_id=tenant_id,
        full_name=body.full_name,
        phone_e164=body.phone_e164,
        channel=LeadChannel.WEB_FORM,
        status=LeadStatus.WON,
        converted_student_id=user.id,
    )
    db.add(lead)
    await db.flush()

    # The package the prospect picked on the public form becomes a Quote
    # against their own Lead -- staff see "quiere la tiquetera de 12" in the
    # CRM immediately, without this creating a paid Membership (no payment
    # has happened yet; that's a separate step via Finance).
    if body.interested_plan_id is not None:
        plan = (
            await db.execute(
                select(MembershipPlan).where(
                    MembershipPlan.id == body.interested_plan_id,
                    MembershipPlan.tenant_id == tenant_id,
                    MembershipPlan.is_active.is_(True),
                )
            )
        ).scalar_one_or_none()
        if plan is not None:
            db.add(
                Quote(
                    tenant_id=tenant_id,
                    lead_id=lead.id,
                    plan_id=plan.id,
                    final_price_cents=plan.price_cents,
                )
            )

    await write_audit_log(
        db,
        tenant_id=tenant_id,
        actor_user_id=user.id,
        actor_ip=actor_ip,
        action="STUDENT_ONBOARDED",
        entity_type="User",
        entity_id=user.id,
        after_state={"lead_id": str(lead.id), "activate_whatsapp": body.activate_whatsapp},
    )
    await db.commit()
    return user
