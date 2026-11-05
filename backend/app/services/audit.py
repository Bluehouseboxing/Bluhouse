import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit import AuditLog
from app.models.user import User


def _format_cop(amount_cents: int) -> str:
    return f"${amount_cents // 100:,}".replace(",", ".")


def _entity_label(log: AuditLog) -> str:
    """Best-effort human label built from whatever the mutation that wrote
    this row actually stored -- never invents detail the row doesn't have."""
    state = log.after_state or log.before_state or {}
    if log.entity_type == "Payment" and "amount_cents" in state:
        return f"Pago · {_format_cop(state['amount_cents'])}"
    if log.entity_type == "Membership" and "expires_on" in state:
        return f"Membresia · vence {state['expires_on']}"
    short_id = str(log.entity_id)[:8] if log.entity_id else "-"
    return f"{log.entity_type} · {short_id}"


async def list_audit_logs(db: AsyncSession, *, tenant_id: uuid.UUID, limit: int = 200) -> list[dict]:
    rows = (
        await db.execute(
            select(AuditLog, User.full_name, User.role)
            .outerjoin(User, AuditLog.actor_user_id == User.id)
            .where(AuditLog.tenant_id == tenant_id)
            .order_by(AuditLog.created_at.desc())
            .limit(limit)
        )
    ).all()

    return [
        {
            "id": str(log.id),
            "actor_name": actor_name or "Sistema",
            "actor_role": actor_role.value if actor_role else "SUPERADMIN",
            "actor_ip": str(log.actor_ip) if log.actor_ip else "-",
            "action": log.action,
            "entity_type": log.entity_type,
            "entity_label": _entity_label(log),
            "created_at": log.created_at.isoformat(),
        }
        for log, actor_name, actor_role in rows
    ]


async def write_audit_log(
    db: AsyncSession,
    *,
    tenant_id: uuid.UUID,
    action: str,
    entity_type: str,
    actor_user_id: uuid.UUID | None = None,
    actor_ip: str | None = None,
    entity_id: uuid.UUID | None = None,
    before_state: dict | None = None,
    after_state: dict | None = None,
) -> None:
    """Appends one row. Called from the service layer right alongside the
    mutation it records, inside the same transaction, so a log entry and
    its mutation always commit or roll back together."""

    db.add(
        AuditLog(
            tenant_id=tenant_id,
            actor_user_id=actor_user_id,
            actor_ip=actor_ip,
            action=action,
            entity_type=entity_type,
            entity_id=entity_id,
            before_state=before_state,
            after_state=after_state,
        )
    )
