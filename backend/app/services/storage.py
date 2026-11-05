"""Payment-proof image storage, backed by Cloudflare R2 (S3-compatible).

There are no real R2 credentials in this environment, so this module is a
thin, explicit boundary: `upload_proof_image` validates and stores bytes,
and raises a clear exception if R2 isn't configured instead of silently
no-opping. Magic-byte and size validation happen in the caller (the
endpoint) BEFORE this function is ever invoked, so this module never has to
re-trust an extension or Content-Type header.
"""

import uuid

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


def upload_proof_image(file_bytes: bytes, content_type: str) -> str:
    """Uploads already-validated image bytes under a random UUID key and
    returns that file_key. Callers MUST have already checked magic bytes
    and size -- this function trusts its input completely."""

    if content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError(f"Unsupported content type: {content_type}")

    extension = ALLOWED_CONTENT_TYPES[content_type]
    file_key = f"payment-proofs/{uuid.uuid4()}.{extension}"

    client = _r2_client()
    client.put_object(
        Bucket=settings.R2_BUCKET,
        Key=file_key,
        Body=file_bytes,
        ContentType=content_type,
    )
    return file_key
