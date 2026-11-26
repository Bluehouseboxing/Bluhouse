from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    phone_e164: str = Field(pattern=r"^\+[1-9]\d{6,14}$")
    password: str = Field(min_length=8, max_length=128)
    totp_code: str | None = Field(default=None, min_length=6, max_length=6)


class MeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    role: str
    full_name: str
    mfa_enabled: bool = False
    # SUPERADMIN sin MFA: el panel lo avisa y las acciones de dinero (aprobar pagos, cerrar mes) quedan bloqueadas.
    mfa_setup_required: bool = False


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=12, max_length=128)


class MfaSetupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    password: str = Field(min_length=8, max_length=128)


class MfaSetupResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    secret: str
    otpauth_uri: str
    qr_png_base64: str


class MfaEnableRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    code: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")
