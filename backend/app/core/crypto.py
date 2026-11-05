"""Symmetric encryption for data at rest that must never sit in plaintext
in Postgres -- today only the Baileys auth state (whatsapp_sessions.
encrypted_auth_state), which is equivalent to a session cookie for the
gym's WhatsApp number."""

import base64
import hashlib

from cryptography.fernet import Fernet

from app.core.config import settings


def _fernet() -> Fernet:
    # Derive a 32-byte urlsafe key from SECRET_KEY so we don't manage a
    # second secret just for this.
    digest = hashlib.sha256(settings.SECRET_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_bytes(raw: bytes) -> bytes:
    return _fernet().encrypt(raw)


def decrypt_bytes(token: bytes) -> bytes:
    return _fernet().decrypt(token)
