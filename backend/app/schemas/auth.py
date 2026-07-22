import re
import uuid
from datetime import datetime
from pydantic import BaseModel, Field, field_validator

class UserRegister(BaseModel):
    full_name: str | None = None
    email: str
    password: str = Field(..., min_length=8)

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one digit")
        return v

class UserLogin(BaseModel):
    email: str
    password: str

class GoogleLoginRequest(BaseModel):
    credential: str

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class TokenWithUser(Token):
    user: "UserResponse"

class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    full_name: str | None = None
    phone: str | None = None
    role: str
    is_active: bool
    google_id: str | None = None
    avatar_url: str | None = None
    auth_provider: str
    email_verified: bool
    last_login: datetime | None = None
    tenant_id: uuid.UUID

    model_config = {"from_attributes": True}

# forward reference
TokenWithUser.model_rebuild()


class SendOtpRequest(BaseModel):
    phone: str


class VerifyOtpRequest(BaseModel):
    phone: str
    otp: str

