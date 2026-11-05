from pydantic import BaseModel, ConfigDict


class AuditLogResponse(BaseModel):
    """Field names match DemoAuditEntry on the frontend exactly."""

    model_config = ConfigDict(extra="forbid")

    id: str
    actor_name: str
    actor_role: str
    actor_ip: str
    action: str
    entity_type: str
    entity_label: str
    created_at: str
