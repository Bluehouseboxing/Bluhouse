"""SOLO DESARROLLO LOCAL: pone la MISMA contraseña (corta y fácil) a TODOS los usuarios de la base local, para no
ir recordando claves mientras se desarrolla.

    DEV_PASSWORD='12345678' python -m app.dev_set_password

Reglas de seguridad:
- Se niega a correr si DATABASE_URL no apunta a localhost/127.0.0.1 (nunca contra Railway/producción).
- El login exige al menos 8 caracteres (`LoginRequest`), así que "1234" no entraría: el mínimo aquí es 8.
- Cierra las sesiones abiertas y limpia bloqueos por intentos fallidos.
- No toca el MFA: si una cuenta lo tiene activo, seguirá pidiendo el código.
Antes de publicar el proyecto, cada cuenta real debe tener una clave propia y fuerte (Mi perfil → Cambiar clave o
`python -m app.reset_admin_password`).
"""

import asyncio
import os
import sys
from urllib.parse import urlparse

from sqlalchemy import select

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.user import User


async def run() -> None:
    host = urlparse(settings.DATABASE_URL.replace("postgresql+asyncpg", "postgresql")).hostname or ""
    if host not in {"localhost", "127.0.0.1", "::1"}:
        sys.exit("dev_set_password solo corre contra una base LOCAL (localhost/127.0.0.1). No se hizo nada.")
    password = os.environ.get("DEV_PASSWORD", "")
    if len(password) < 8:
        sys.exit("Falta DEV_PASSWORD (mínimo 8 caracteres: el login no acepta menos).")

    hashed = hash_password(password)
    async with AsyncSessionLocal() as db:
        users = (await db.execute(select(User))).scalars().all()
        for u in users:
            u.hashed_password = hashed
            u.failed_login_count = 0
            u.locked_until = None
            u.token_version += 1
        await db.commit()
    print(f"Contraseña de desarrollo aplicada a {len(users)} usuarios de la base local ({host}).")


if __name__ == "__main__":
    asyncio.run(run())
