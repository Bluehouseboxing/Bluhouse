from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NotificationItem(BaseModel):
    """Misma forma que DemoNotification del ERP (sin `read`: eso es estado de cada navegador)."""

    model_config = ConfigDict(extra="forbid")

    id: str  # estable mientras la situacion no cambie; si cambia (otro conteo) el id cambia y reaparece como no leida
    kind: str
    title: str
    description: str
    created_at: datetime
