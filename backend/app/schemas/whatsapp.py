from pydantic import BaseModel, ConfigDict


class WhatsappMessageResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    to_name: str
    text: str
    sent_at: str
    status: str


class WhatsappStatusResponse(BaseModel):
    """Field names match DemoWhatsappStatus on the frontend exactly."""

    model_config = ConfigDict(extra="forbid")

    connected: bool
    phone_e164: str
    qr_image_base64: str | None = None
    last_messages: list[WhatsappMessageResponse]
