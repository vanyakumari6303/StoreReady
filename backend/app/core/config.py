import os
from typing import Any, List, Union
from pydantic import AnyHttpUrl, BeforeValidator, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing_extensions import Annotated


import json

def parse_cors(v: Any) -> list[str]:
    if isinstance(v, str) and not v.startswith("["):
        return [i.strip() for i in v.split(",")]
    elif isinstance(v, str) and v.startswith("["):
        try:
            parsed = json.loads(v)
            if isinstance(parsed, list):
                return [str(item) for item in parsed]
        except Exception:
            pass
    elif isinstance(v, list):
        return [str(item) for item in v]
    raise ValueError(f"Could not parse CORS origins: {v}")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "StoreReady"
    ENVIRONMENT: str = "development"
    TESTING: bool = False
    # Base URL for the API (used to construct OAuth redirect URIs)
    API_BASE_URL: str = "http://localhost:8000"

    # Optional explicit Google redirect URI (overrides constructed one)
    GOOGLE_REDIRECT_URI: str | None = None

    BACKEND_CORS_ORIGINS: Annotated[
        Union[List[str], str], BeforeValidator(parse_cors)
    ] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
    ]

    # Database Settings
    # Supports postgresql+asyncpg://
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/storeready"

    # JWT Authentication
    JWT_SECRET_KEY: str = "super_secret_jwt_key_change_me_in_production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    INTEGRATIONS_ENCRYPTION_KEY: str = "8qSPYS4xa96tG2QxRjILJfNdmNuTa6e9bujPxLQg5sQ="

    # Test Database URL
    TEST_DATABASE_URL: str = "sqlite+aiosqlite:///:memory:"

    # Razorpay Credentials
    RAZORPAY_ENABLED: bool = False
    RAZORPAY_KEY_ID: str | None = None
    RAZORPAY_KEY_SECRET: str | None = None
    RAZORPAY_WEBHOOK_SECRET: str | None = None

    # Twilio SMS Credentials
    TWILIO_ACCOUNT_SID: str | None = None
    TWILIO_AUTH_TOKEN: str | None = None
    TWILIO_VERIFY_SERVICE_SID: str | None = None
    TWILIO_PHONE_NUMBER: str | None = None
    TWILIO_FROM_NUMBER: str | None = None

    # Google OAuth Credentials
    GOOGLE_CLIENT_ID: str | None = None
    GOOGLE_CLIENT_SECRET: str | None = None

    # Rate Limiting Settings
    RATE_LIMIT_LOGIN_MAX: int = 5
    RATE_LIMIT_LOGIN_WINDOW: int = 60
    RATE_LIMIT_WEBHOOK_MAX: int = 60
    RATE_LIMIT_WEBHOOK_WINDOW: int = 60
    RATE_LIMIT_VERIFY_MAX: int = 60
    RATE_LIMIT_VERIFY_WINDOW: int = 60

    # Redis Settings
    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_MAX_CONNECTIONS: int = 20
    REDIS_SOCKET_TIMEOUT: int = 5
    REDIS_SOCKET_CONNECT_TIMEOUT: int = 5

    # Scheduler Settings
    START_SCHEDULER: bool = True

    # Shipping Webhook Secret
    SHIPPING_WEBHOOK_SECRET: str = "secret-webhook-key"

    # WhatsApp Cloud API Credentials
    WHATSAPP_CLOUD_API_TOKEN: str | None = None
    WHATSAPP_CLOUD_PHONE_NUMBER_ID: str | None = None
    WHATSAPP_WEBHOOK_VERIFY_TOKEN: str | None = None
    WHATSAPP_APP_SECRET: str | None = None

    # Shiprocket Credentials
    SHIPROCKET_EMAIL: str | None = None
    SHIPROCKET_PASSWORD: str | None = None

    # Delhivery Credentials
    DELHIVERY_TOKEN: str | None = None

    # Sentry Error Tracking
    SENTRY_DSN: str | None = None
    SENTRY_ENVIRONMENT: str | None = None
    SENTRY_TRACES_SAMPLE_RATE: float = 0.1
    SENTRY_PROFILES_SAMPLE_RATE: float = 0.1

    @model_validator(mode="after")
    def validate_razorpay_credentials(self) -> "Settings":
        if self.RAZORPAY_ENABLED:
            missing = []
            if not self.RAZORPAY_KEY_ID:
                missing.append("RAZORPAY_KEY_ID")
            if not self.RAZORPAY_KEY_SECRET:
                missing.append("RAZORPAY_KEY_SECRET")
            if not self.RAZORPAY_WEBHOOK_SECRET:
                missing.append("RAZORPAY_WEBHOOK_SECRET")
            if missing:
                raise ValueError(
                    f"Razorpay is enabled, but the following credentials are missing or empty: {', '.join(missing)}"
                )
        return self


settings = Settings()
