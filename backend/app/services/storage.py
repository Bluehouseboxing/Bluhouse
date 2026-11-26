"""Payment-proof image storage, backed by Cloudflare R2 (S3-compatible).

There are no real R2 credentials in this environment, so this module is a
thin, explicit boundary: `upload_proof_image` validates and stores bytes,
and raises a clear exception if R2 isn't configured instead of silently
no-opping. Magic-byte and size validation happen in the caller (the
endpoint) BEFORE this function is ever invoked, so this module never has to
re-trust an extension or Content-Type header.
"""

import re
import uuid
from pathlib import Path

import boto3
from botocore.config import Config as BotoConfig

from app.core.config import settings

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}


class StorageNotConfiguredError(RuntimeError):
    """Raised when R2 credentials are missing -- fails loudly instead of
    pretending the upload succeeded."""


def _r2_client():
    if not (
        settings.R2_ACCOUNT_ID
        and settings.R2_ACCESS_KEY_ID
        and settings.R2_SECRET_ACCESS_KEY
        and settings.R2_BUCKET
    ):
        raise StorageNotConfiguredError(
            "R2 storage is not configured: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, "
            "R2_SECRET_ACCESS_KEY and R2_BUCKET must all be set."
        )

    endpoint_url = f"https://{settings.R2_ACCOUNT_ID}.r2.cloudflarestorage.com"
    return boto3.client(
        "s3",
        endpoint_url=endpoint_url,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
        config=BotoConfig(signature_version="s3v4"),
    )


_KEY_RE = re.compile(r"^payment-proofs/[0-9a-f-]{36}\.(jpg|png|webp)$")


def _local_path(file_key: str) -> Path:
    # La clave la genera el servidor, pero se valida igual: nunca se concatena algo que no cumpla el patron.
    if not _KEY_RE.match(file_key):
        raise ValueError("Invalid file key")
    return Path(settings.LOCAL_STORAGE_DIR or "") / file_key


def _use_local() -> bool:
    r2_ready = all([settings.R2_ACCOUNT_ID, settings.R2_ACCESS_KEY_ID, settings.R2_SECRET_ACCESS_KEY, settings.R2_BUCKET])
    return bool(settings.LOCAL_STORAGE_DIR) and not r2_ready


def upload_proof_image(file_bytes: bytes, content_type: str) -> str:
    """Guarda bytes YA validados bajo una clave UUID aleatoria y devuelve esa clave. R2 en produccion;
    carpeta local solo si LOCAL_STORAGE_DIR esta definido y R2 no (desarrollo)."""

    if content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError(f"Unsupported content type: {content_type}")

    extension = ALLOWED_CONTENT_TYPES[content_type]
    file_key = f"payment-proofs/{uuid.uuid4()}.{extension}"

    if _use_local():
        path = _local_path(file_key)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(file_bytes)
        return file_key

    client = _r2_client()
    client.put_object(Bucket=settings.R2_BUCKET, Key=file_key, Body=file_bytes, ContentType=content_type)
    return file_key


def read_proof_image(file_key: str) -> tuple[bytes, str]:
    """Lee un comprobante ya guardado. Devuelve (bytes, content_type)."""
    if not _KEY_RE.match(file_key):
        raise ValueError("Invalid file key")
    content_type = {v: k for k, v in ALLOWED_CONTENT_TYPES.items()}[file_key.rsplit(".", 1)[1]]
    if _use_local():
        return _local_path(file_key).read_bytes(), content_type
    obj = _r2_client().get_object(Bucket=settings.R2_BUCKET, Key=file_key)
    return obj["Body"].read(), content_type
