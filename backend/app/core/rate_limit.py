from slowapi import Limiter
from starlette.requests import Request

from app.core.config import settings


def client_ip(request: Request) -> str:
    """IP real del cliente para el rate limiting.

    Detrás del proxy de Railway `request.client.host` es la IP del proxy: todos los usuarios
    compartirían un solo contador (un intento fallido bloquearía a todo el mundo). Con
    TRUST_PROXY_HEADERS=true se usa la última entrada de X-Forwarded-For, la que añade el
    proxy de confianza; las anteriores las puede falsificar el cliente. Nunca se activa por defecto.
    Con varios proxies de confianza encadenados (TRUSTED_PROXY_HOPS), cada uno agrega una entrada: la del cliente
    es la que puso el primero, es decir, la N-ésima desde el final.
    """
    if settings.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for", "")
        parts = [p.strip() for p in forwarded.split(",") if p.strip()]
        if parts:
            hops = max(1, settings.TRUSTED_PROXY_HOPS)
            return parts[max(0, len(parts) - hops)]  # con menos entradas que proxies (servidor a servidor) no se sale del rango
    return request.client.host if request.client else "unknown"


limiter = Limiter(key_func=client_ip)
