"""Restablece la contraseña del SUPERADMIN cuando se perdió. La corre una persona con acceso al servidor/terminal.

Uso:
    ADMIN_NEW_PASSWORD='<al menos 12 caracteres>' python -m app.reset_admin_password
    (opcional) ADMIN_PHONE='+573058166733'   # por defecto: el único SUPERADMIN, o el que indique este valor

La contraseña NUNCA va en el código ni se imprime: se lee de ADMIN_NEW_PASSWORD. Además cierra todas las sesiones
abiertas de esa cuenta (token_version) y limpia el bloqueo por intentos fallidos. No toca el MFA: si ya estaba activo,
seguirá pidiendo el código de la app.
"""

import asyncio
import os
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import AsyncSessionLocal
from app.models.enums import UserRole
from app.models.user import User


async def reset() -> None:
    password = os.environ.get("ADMIN_NEW_PASSWORD", "")
    if len(password) < 12:
        sys.exit("Falta ADMIN_NEW_PASSWORD (mínimo 12 caracteres). No hay contraseña por defecto, a propósito.")
    phone = os.environ.get("ADMIN_PHONE")

    async with AsyncSessionLocal() as db:
        query = select(User).where(User.role == UserRole.SUPERADMIN)
        if phone:
            query = query.where(User.phone_e164 == phone)
        admins = (await db.execute(query)).scalars().all()
        if len(admins) != 1:
            sys.exit(f"Se esperaba exactamente 1 SUPERADMIN y hay {len(admins)}. Indica ADMIN_PHONE para elegir.")
        admin = admins[0]
        admin.hashed_password = hash_password(password)
        admin.failed_login_count = 0
        admin.locked_until = None
        admin.token_version += 1  # invalida las sesiones y tokens ya emitidos
        await db.commit()
        print(f"Contraseña restablecida para {admin.phone_e164}. Se cerraron sus sesiones abiertas.")


if __name__ == "__main__":
    asyncio.run(reset())
