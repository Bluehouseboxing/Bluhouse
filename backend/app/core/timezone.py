"""Zona horaria del club. Todo "hoy", "este mes" y las horas de las plantillas de clase
se interpretan en hora de Bogotá, no en la del servidor (Railway corre en UTC)."""

from datetime import date, datetime
from zoneinfo import ZoneInfo

BOGOTA = ZoneInfo("America/Bogota")


def today_bogota() -> date:
    return datetime.now(BOGOTA).date()
