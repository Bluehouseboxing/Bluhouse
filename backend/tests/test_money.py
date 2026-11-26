"""Los montos en centavos de COP no caben en INTEGER de 32 bits: deben ser BIGINT."""

from datetime import date

from app.models.enums import PaymentMethod, PaymentSource, PaymentStatus
from app.models.finance import Payment

from .conftest import make_tenant


async def test_un_pago_mayor_a_21_millones_de_pesos_se_guarda(db):
    tenant = await make_tenant(db)
    big = 5_000_000_00 * 10  # 50 millones de pesos en centavos = 5.000.000.000 > 2^31
    db.add(Payment(tenant_id=tenant.id, source=PaymentSource.MEMBERSHIP, method=PaymentMethod.CASH,
                   status=PaymentStatus.APPROVED, amount_cents=big, proof_file_key="k"))
    await db.commit()
    saved = (await db.execute(__import__("sqlalchemy").select(Payment))).scalar_one()
    assert saved.amount_cents == big
