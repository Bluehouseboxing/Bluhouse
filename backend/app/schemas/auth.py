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
