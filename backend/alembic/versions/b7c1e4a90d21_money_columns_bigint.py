"""money columns to BIGINT

Los montos se guardan en centavos de COP: con INTEGER (32 bits) el tope es ~21,4 millones de pesos,
y el ingreso bruto de un solo mes ya puede superarlo (el cierre mensual fallaba con 500).

Revision ID: b7c1e4a90d21
Revises: df797f943117
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "b7c1e4a90d21"
down_revision: Union[str, None] = "df797f943117"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column("payments", "amount_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("expenses", "amount_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("payroll_entries", "amount_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("partner_distributions", "amount_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("monthly_closings", "gross_income_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("monthly_closings", "fixed_expenses_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("monthly_closings", "payroll_total_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)
    op.alter_column("monthly_closings", "net_profit_cents", existing_type=sa.Integer(), type_=sa.BigInteger(), existing_nullable=False)


def downgrade() -> None:
    op.alter_column("payments", "amount_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("expenses", "amount_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("payroll_entries", "amount_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("partner_distributions", "amount_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("monthly_closings", "gross_income_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("monthly_closings", "fixed_expenses_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("monthly_closings", "payroll_total_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
    op.alter_column("monthly_closings", "net_profit_cents", existing_type=sa.BigInteger(), type_=sa.Integer(), existing_nullable=False)
