"""payments and auth hardening

Pagos: huella (SHA-256 de los píxeles) del comprobante para que la misma captura no sirva para varios
pagos, clave de idempotencia contra el doble envío y quién registró el pago.
Usuarios: contador de intentos fallidos + bloqueo temporal, último paso TOTP usado (anti-replay) y
versión de sesión (cerrar sesión / cambiar clave invalida los tokens ya emitidos).

Revision ID: c2d5f8a31e07
Revises: b7c1e4a90d21
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "c2d5f8a31e07"
down_revision: Union[str, None] = "b7c1e4a90d21"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("payments", sa.Column("proof_sha256", sa.String(64), nullable=True))
    op.add_column("payments", sa.Column("idempotency_key", sa.String(80), nullable=True))
    op.add_column(
        "payments",
        sa.Column("created_by_user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True),
    )
    # Un comprobante solo puede respaldar un pago vivo; uno rechazado libera su huella.
    op.create_index(
        "uq_payments_proof_active", "payments", ["tenant_id", "proof_sha256"], unique=True,
        postgresql_where=sa.text("proof_sha256 IS NOT NULL AND status <> 'REJECTED'"),
    )
    op.create_index(
        "uq_payments_idempotency", "payments", ["tenant_id", "idempotency_key"], unique=True,
        postgresql_where=sa.text("idempotency_key IS NOT NULL"),
    )

    op.add_column("users", sa.Column("failed_login_count", sa.Integer(), nullable=False, server_default="0"))
    op.add_column("users", sa.Column("locked_until", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("totp_last_step", sa.BigInteger(), nullable=True))
    op.add_column("users", sa.Column("token_version", sa.Integer(), nullable=False, server_default="0"))
    # El secreto TOTP se guarda cifrado (Fernet, ~100 caracteres): 64 ya no alcanza.
    op.alter_column("users", "totp_secret", existing_type=sa.String(64), type_=sa.String(255), existing_nullable=True)


def downgrade() -> None:
    op.alter_column("users", "totp_secret", existing_type=sa.String(255), type_=sa.String(64), existing_nullable=True)
    op.drop_column("users", "token_version")
    op.drop_column("users", "totp_last_step")
    op.drop_column("users", "locked_until")
    op.drop_column("users", "failed_login_count")
    op.drop_index("uq_payments_idempotency", table_name="payments")
    op.drop_index("uq_payments_proof_active", table_name="payments")
    op.drop_column("payments", "created_by_user_id")
    op.drop_column("payments", "idempotency_key")
    op.drop_column("payments", "proof_sha256")
