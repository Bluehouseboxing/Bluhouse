from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    SECRET_KEY: str
    DATABASE_URL: str

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 20
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    JWT_ALGORITHM: str = "HS256"

    COOKIE_DOMAIN: str | None = None
    COOKIE_SECURE: bool = True

    WHATSAPP_INTERNAL_WEBHOOK_SECRET: str

    R2_ACCOUNT_ID: str | None = None
    R2_ACCESS_KEY_ID: str | None = None
    R2_SECRET_ACCESS_KEY: str | None = None
    R2_BUCKET: str | None = None
    # Solo desarrollo local: carpeta donde guardar los comprobantes si R2 no esta configurado.
    LOCAL_STORAGE_DIR: str | None = None

    # SUPERADMIN sin MFA no puede aprobar pagos ni cerrar el mes (puede activarlo desde su perfil).
    REQUIRE_ADMIN_MFA: bool = True
    LOGIN_MAX_FAILED_ATTEMPTS: int = 5
    LOGIN_LOCK_MINUTES: int = 15

    CORS_ORIGINS: str = "http://localhost:5173"

    # true solo detrás de un proxy de confianza (Railway, Render): usa X-Forwarded-For para identificar al cliente.
    TRUST_PROXY_HEADERS: bool = False
    # Cuántos proxies de confianza hay delante (Render solo = 1; ERP en Netlify que reenvía a Render = 2):
    # se toma la entrada de X-Forwarded-For que agregó el primero de ellos, la única que el cliente no controla.
    TRUSTED_PROXY_HOPS: int = 1

    # /docs y /openapi.json solo si se pide de forma explícita (nunca en producción).
    ENABLE_DOCS: bool = False

    @field_validator("DATABASE_URL")
    @classmethod
    def _asyncpg_url(cls, v: str) -> str:
        """Acepta la cadena tal como la entregan Neon o Render (`postgresql://…?sslmode=require&channel_binding=require`)
        y la deja como la espera el driver asyncpg: esquema `postgresql+asyncpg` y `ssl=require`."""
        for prefix in ("postgresql://", "postgres://"):
            if v.startswith(prefix):
                v = "postgresql+asyncpg://" + v[len(prefix):]
        parts = urlsplit(v)
        query = []
        for key, value in parse_qsl(parts.query, keep_blank_values=True):
            if key == "channel_binding":
                continue
            if key == "sslmode":
                key, value = "ssl", ("require" if value in {"require", "verify-ca", "verify-full"} else value)
            query.append((key, value))
        return urlunsplit(parts._replace(query=urlencode(query)))

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()  # type: ignore[call-arg]
