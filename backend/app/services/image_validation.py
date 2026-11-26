"""Real magic-byte sniffing for uploaded payment-proof images.

Never trust the client-supplied Content-Type header or the filename
extension -- both are attacker-controlled. This module inspects the actual
first bytes of the file. `python-magic` is used when available (it also
needs libmagic on the host); otherwise a manual byte-signature check is the
fallback, so this still works in environments without libmagic installed.
"""

try:
    import magic  # type: ignore

    _HAS_PYTHON_MAGIC = True
except ImportError:  # pragma: no cover - environment-dependent
    _HAS_PYTHON_MAGIC = False

MAX_PROOF_IMAGE_BYTES = 3 * 1024 * 1024  # 3 MB

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}

_JPEG_MAGIC = b"\xff\xd8\xff"
_PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
_RIFF_MAGIC = b"RIFF"
_WEBP_MAGIC = b"WEBP"


def _sniff_manual(file_bytes: bytes) -> str | None:
    if file_bytes.startswith(_JPEG_MAGIC):
        return "image/jpeg"
    if file_bytes.startswith(_PNG_MAGIC):
        return "image/png"
    if (
        len(file_bytes) >= 12
        and file_bytes[0:4] == _RIFF_MAGIC
        and file_bytes[8:12] == _WEBP_MAGIC
    ):
        return "image/webp"
    return None


def detect_real_content_type(file_bytes: bytes) -> str | None:
    """Returns the sniffed MIME type, or None if it isn't a recognized
    (and allowed) image format. Always inspects actual bytes, never the
    declared Content-Type or filename."""

    if _HAS_PYTHON_MAGIC:
        try:
            detected = magic.from_buffer(file_bytes, mime=True)
        except Exception:  # pragma: no cover - libmagic runtime failure
            detected = None
        if detected in ALLOWED_IMAGE_TYPES:
            return detected
        # python-magic can be stricter/looser than our manual check on
        # some webp variants; fall through to the manual sniff before
        # giving up entirely.

    manual = _sniff_manual(file_bytes)
    if manual in ALLOWED_IMAGE_TYPES:
        return manual
    return None


def validate_proof_image(file_bytes: bytes) -> str:
    """Validates size and real magic bytes. Returns the sniffed content
    type on success, raises ValueError with a human-readable reason on
    failure. Never executes or interprets the file -- only reads header
    bytes for signature matching."""

    if not file_bytes:
        raise ValueError("Empty file")

    if len(file_bytes) > MAX_PROOF_IMAGE_BYTES:
        raise ValueError("File exceeds the 3MB limit")

    content_type = detect_real_content_type(file_bytes)
    if content_type is None:
        raise ValueError("File is not a valid JPEG, PNG or WEBP image")

    return content_type


# --------------------------------------------------------------------------
# Normalizacion: el comprobante se DECODIFICA y se vuelve a codificar
# --------------------------------------------------------------------------
# Sirve para tres cosas: (1) descarta archivos que tienen firma de imagen pero no decodifican (polyglots),
# (2) elimina EXIF/GPS y cualquier carga embebida, (3) produce la huella de los pixeles con la que se
# detecta el mismo comprobante usado en varios pagos aunque cambien sus metadatos.

MAX_PIXELS = 25_000_000  # ~5000x5000: por encima se rechaza (bomba de descompresion)
MAX_SIDE = 2400  # se reduce para que el admin lo vea rapido y el almacenamiento no crezca sin limite


def normalize_proof_image(file_bytes: bytes) -> tuple[bytes, str, str]:
    """Devuelve (jpeg_limpio, 'image/jpeg', sha256_de_pixeles). Lanza ValueError si no es una imagen valida."""
    import hashlib
    import io

    from PIL import Image, ImageOps, UnidentifiedImageError

    Image.MAX_IMAGE_PIXELS = MAX_PIXELS
    try:
        with Image.open(io.BytesIO(file_bytes)) as img:
            if img.width * img.height > MAX_PIXELS:
                raise ValueError("Image is too large")
            img = ImageOps.exif_transpose(img)  # respeta la orientacion y luego se descartan los metadatos
            img = img.convert("RGB")
            if max(img.size) > MAX_SIDE:
                img.thumbnail((MAX_SIDE, MAX_SIDE))
            pixels = img.tobytes()
            digest = hashlib.sha256(img.size[0].to_bytes(4, "big") + img.size[1].to_bytes(4, "big") + pixels).hexdigest()
            out = io.BytesIO()
            img.save(out, format="JPEG", quality=88, optimize=True)
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError) as exc:
        raise ValueError("File is not a valid JPEG, PNG or WEBP image") from exc
    return out.getvalue(), "image/jpeg", digest
