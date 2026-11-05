from io import BytesIO

import qrcode
from PIL import Image, ImageDraw, ImageFont

from app.core.security import issue_qr_payload
from app.models.event import EventTicket

_CANVAS_SIZE = (600, 760)
_QR_BOX = (60, 60, 540, 540)


def render_ticket_image(ticket: EventTicket, event_name: str, ticket_type_name: str) -> bytes:
    """Builds the PNG a buyer screenshots/saves to show at the door. Kept
    entirely in memory (BytesIO in, BytesIO out) -- Railway's filesystem is
    ephemeral and writing to disk here would just be wasted churn."""

    payload = issue_qr_payload(ticket.qr_token)

    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2)
    qr.add_data(payload)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    qr_size = _QR_BOX[2] - _QR_BOX[0]
    qr_img = qr_img.resize((qr_size, qr_size))

    canvas = Image.new("RGB", _CANVAS_SIZE, color="white")
    canvas.paste(qr_img, (_QR_BOX[0], _QR_BOX[1]))

    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()

    lines = [
        event_name,
        ticket_type_name,
        ticket.buyer_full_name,
    ]
    y = _QR_BOX[3] + 30
    for line in lines:
        bbox = draw.textbbox((0, 0), line, font=font)
        text_width = bbox[2] - bbox[0]
        x = (_CANVAS_SIZE[0] - text_width) / 2
        draw.text((x, y), line, fill="black", font=font)
        y += 30

    buffer = BytesIO()
    canvas.save(buffer, format="PNG")
    return buffer.getvalue()
