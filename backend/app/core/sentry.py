import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
from sentry_sdk.integrations.redis import RedisIntegration
from sentry_sdk.integrations.logging import LoggingIntegration
from typing import Literal
from app.core.config import settings


def init_sentry() -> None:
    """Initialize Sentry SDK for error tracking and performance monitoring."""
    if not settings.SENTRY_DSN:
        return

    sentry_logging = LoggingIntegration(
        level=None,  # Capture all levels as breadcrumbs
        event_level=None,  # Don't send logs as events by default
    )

    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        environment=settings.SENTRY_ENVIRONMENT or settings.ENVIRONMENT,
        traces_sample_rate=settings.SENTRY_TRACES_SAMPLE_RATE,
        profiles_sample_rate=settings.SENTRY_PROFILES_SAMPLE_RATE,
        integrations=[
            FastApiIntegration(
                transaction_style="endpoint",
                failed_request_status_codes={400, 401, 403, 404, 500, 502, 503, 504},
            ),
            StarletteIntegration(transaction_style="endpoint"),
            SqlalchemyIntegration(),
            RedisIntegration(),
            sentry_logging,
        ],
        # Set release version
        release=settings.PROJECT_NAME,
        # Enable debug mode in development
        debug=settings.ENVIRONMENT == "development",
        # Attach stack traces
        attach_stacktrace=True,
        # Send default PII
        send_default_pii=True,
    )


def capture_exception(exc: Exception, **kwargs) -> str | None:
    """Capture an exception and return the event ID."""
    return sentry_sdk.capture_exception(exc, **kwargs)


def capture_message(
    message: str, 
    level: Literal["fatal", "critical", "error", "warning", "info", "debug"] | None = "info", 
    **kwargs
) -> str | None:
    """Capture a message and return the event ID."""
    return sentry_sdk.capture_message(message, level=level, **kwargs)


def set_user_context(user_id: str, email: str | None = None, **extra) -> None:
    """Set user context for Sentry events."""
    sentry_sdk.set_user({"id": user_id, "email": email, **extra})


def set_tenant_context(tenant_id: str, **extra) -> None:
    """Set tenant context for Sentry events."""
    sentry_sdk.set_tag("tenant_id", tenant_id)
    for key, value in extra.items():
        sentry_sdk.set_tag(key, value)


def add_breadcrumb(
    message: str,
    category: str = "custom",
    level: str = "info",
    data: dict | None = None,
) -> None:
    """Add a breadcrumb to the current scope."""
    sentry_sdk.add_breadcrumb(
        message=message,
        category=category,
        level=level,
        data=data or {},
    )