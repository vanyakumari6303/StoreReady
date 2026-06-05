import uuid
from typing import AsyncGenerator
from fastapi import Depends, Header
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.exceptions import (
    AuthenticationException,
    AuthorizationException,
    TenantNotFoundException,
)
from app.core.security import decode_token
from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User

# OAuth2 scheme configures token route location
reusable_oauth2 = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login",
    auto_error=False
)


async def get_current_tenant(
    x_tenant_id: str = Header(..., alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db)
) -> Tenant:
    """
    Dependency that extracts the tenant ID from the X-Tenant-ID header,
    verifies it exists and is active in the database.
    """
    try:
        tenant_uuid = uuid.UUID(x_tenant_id)
    except ValueError:
        raise TenantNotFoundException(
            "Invalid X-Tenant-ID header format. Must be a valid UUID."
        )

    result = await db.execute(select(Tenant).where(Tenant.id == tenant_uuid))
    tenant = result.scalar_one_or_none()

    if not tenant:
        raise TenantNotFoundException("Tenant not found.")
    if not tenant.is_active:
        raise TenantNotFoundException("Tenant is inactive.")

    return tenant


async def get_current_user(
    token: str = Depends(reusable_oauth2),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Dependency that decodes the JWT, validates user identity, and ensures
    tenant isolation boundaries are respected.
    """
    if not token:
        raise AuthenticationException("Missing authentication token")

    payload = decode_token(token)
    if not payload:
        raise AuthenticationException("Could not validate credentials")

    user_id = payload.get("sub")
    token_tenant_id = payload.get("tenant_id")

    if not user_id or not token_tenant_id:
        raise AuthenticationException("Invalid token claims")

    # Guard 1: Verify token tenant payload matches request tenant header context
    if str(tenant.id) != token_tenant_id:
        raise AuthorizationException("Token tenant scope mismatch")

    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise AuthenticationException("Invalid user ID in token")

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()

    if not user:
        raise AuthenticationException("User not found")
    if not user.is_active:
        raise AuthenticationException("User is deactivated")

    # Guard 2: Verify user actually belongs to this tenant in database records
    if user.tenant_id != tenant.id:
        raise AuthorizationException("User does not belong to this tenant")

    return user


async def get_current_active_superuser(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency that asserts the current user is a superuser.
    """
    if not current_user.is_superuser:
        raise AuthorizationException("Not enough permissions")
    return current_user
