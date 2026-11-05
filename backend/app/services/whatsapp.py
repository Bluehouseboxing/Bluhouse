"""Read-only status for the Conexion WhatsApp panel.

No Baileys engine is actually connected in this environment (that's a
separate Node service -- see /whatsapp-engine), so this honestly reports
"not connected, no QR" rather than faking a live session. Once the engine
writes real rows to WhatsappSession/WhatsappJobQueue, this starts returning
real data with no further changes needed here.
"""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.enums import JobQueueStatus
from app.models.tenant import Tenant
from app.models.user import User
from app.models.whatsapp import WhatsappJobQueue, WhatsappSession


async def get_whatsapp_status(db: AsyncSession, *, tenant_id: uuid.UUID) -> dict:
    tenant = (await db.execute(select(Tenant).where(Tenant.id == tenant_id))).scalar_one()

    session = (
        await db.execute(
            select(WhatsappSession)
            .where(WhatsappSession.tenant_id == tenant_id, WhatsappSession.label == "primary")
            .order_by(WhatsappSession.created_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    sent_jobs = (
        await db.execute(
            select(WhatsappJobQueue)
            .where(WhatsappJobQueue.tenant_id == tenant_id, WhatsappJobQueue.status == JobQueueStatus.SENT)
            .order_by(WhatsappJobQueue.sent_at.desc())
            .limit(10)
        )
    ).scalars().all()

    # Best-effort name resolution: the queue only stores the raw phone
    # number (it's a relay for whatsapp-engine, not a CRM), so we look up
    # whichever User/Lead owns that number for a friendlier "to_name" --
    # falling back to the bare phone if nobody matches.
    phones = {job.to_phone_e164 for job in sent_jobs}
    name_by_phone: dict[str, str] = {}
    if phones:
        rows = (
            await db.execute(
                select(User.phone_e164, User.full_name).where(
                    User.tenant_id == tenant_id, User.phone_e164.in_(phones)
                )
            )
        ).all()
        name_by_phone = dict(rows)

    last_messages = [
        {
            "id": str(job.id),
            "to_name": name_by_phone.get(job.to_phone_e164, job.to_phone_e164),
            "text": job.text_body or "(mensaje con imagen adjunta)",
            "sent_at": job.sent_at.isoformat() if job.sent_at else job.created_at.isoformat(),
            # No hay seguimiento de "leido" todavia (requeriria el recibo de
            # lectura de WhatsApp, que whatsapp-engine aun no reenvia) -- se
            # reporta como enviado, sin inventar un estado que no se mide.
            "status": "ENVIADO",
        }
        for job in sent_jobs
    ]

    return {
        "connected": session.is_connected if session else False,
        "phone_e164": tenant.whatsapp_phone_e164 or "",
        "qr_image_base64": None,
        "last_messages": last_messages,
    }
