"""Cifrado simétrico para datos en reposo que no deben estar en claro en Postgres.

- `encrypt_bytes` / `decrypt_bytes`: estado de autenticación de Baileys (whatsapp_sessions.encrypted_auth_state),
  equivalente a la cookie de sesión del WhatsApp del gimnasio. Clave derivada de SECRET_KEY (SHA-256); NO se cambió,
  para no invalidar lo ya guardado.
- `encrypt_secret` / `decrypt_secret`: secreto TOTP (MFA) de cada usuario. Su clave se DERIVA con HKDF y una etiqueta
  propia, de modo que no comparte clave con la firma de JWT/QR ni con el cifrado de WhatsApp: filtrar una no
  compromete a las otras. Rotar SECRET_KEY invalida lo guardado (habría que re-enrolar MFA), igual que las sesiones.
"""

import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.core.config import settings


def _fernet() -> Fernet:
    digest = hashlib.sha256(settings.SECRET_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


def encrypt_bytes(raw: bytes) -> bytes:
    return _fernet().encrypt(raw)


def decrypt_bytes(token: bytes) -> bytes:
    return _fernet().decrypt(token)


_PREFIX = "enc:v1:"


def _derived_fernet(label: bytes) -> Fernet:
    key = HKDF(algorithm=hashes.SHA256(), length=32, salt=None, info=label).derive(settings.SECRET_KEY.encode())
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_secret(plain: str, *, label: bytes = b"bluehouse-totp-v1") -> str:
    return _PREFIX + _derived_fernet(label).encrypt(plain.encode()).decode()


def decrypt_secret(stored: str, *, label: bytes = b"bluehouse-totp-v1") -> str:
    """Acepta valores sin prefijo (guardados antes del cifrado) para no romper cuentas existentes."""
    if not stored.startswith(_PREFIX):
        return stored
    try:
        return _derived_fernet(label).decrypt(stored[len(_PREFIX):].encode()).decode()
    except InvalidToken as exc:
        raise ValueError("No se pudo descifrar el secreto (¿cambió SECRET_KEY?)") from exc
