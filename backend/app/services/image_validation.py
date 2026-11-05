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
