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

    # true solo detrás de un proxy de confianza (Railway): usa X-Forwarded-For para identificar al cliente.
    TRUST_PROXY_HEADERS: bool = False

    # /docs y /openapi.json solo si se pide de forma explícita (nunca en producción).
    ENABLE_DOCS: bool = False

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]


settings = Settings()  # type: ignore[call-arg]
