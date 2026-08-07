import uuid
from typing import AsyncGenerator
from fastapi import Depends, Header, Request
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
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db)
) -> Tenant:
    """
    Dependency that extracts the tenant ID from the X-Tenant-ID header,
    or falls back to the first active tenant in the database for storefront endpoints.
    """
    tenant = None
    if x_tenant_id:
        try:
            tenant_uuid = uuid.UUID(x_tenant_id)
            result = await db.execute(select(Tenant).where(Tenant.id == tenant_uuid))
            tenant = result.scalar_one_or_none()
        except ValueError:
            pass

    if not tenant:
        result = await db.execute(select(Tenant).where(Tenant.is_active == True).order_by(Tenant.created_at.asc()).limit(1))
        tenant = result.scalar_one_or_none()

    if not tenant:
        raise TenantNotFoundException("Tenant not found.")
    if not tenant.is_active:
        raise TenantNotFoundException("Tenant is inactive.")

    return tenant


async def get_current_user(
    request: Request = None,
    token: str = Depends(reusable_oauth2),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Dependency that decodes the JWT, validates user identity, and ensures
    tenant isolation boundaries are respected for admin users.
    """
    if not token:
        raise AuthenticationException("Missing authentication token")

    payload = decode_token(token, expected_type="access")
    if not payload:
        raise AuthenticationException("Could not validate credentials")

    # Enforce admin scope for backend admin routes
    if payload.get("scope", "admin") != "admin":
        raise AuthorizationException("Invalid token scope: expected admin")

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

    if request is not None:
        request.state.user_id = user.id

    return user


async def get_current_storefront_user(
    request: Request = None,
    token: str = Depends(reusable_oauth2),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    Dependency that decodes the JWT, validates user identity, and ensures
    tenant isolation boundaries are respected for storefront customer users.
    """
    if not token:
        raise AuthenticationException("Missing authentication token")

    payload = decode_token(token, expected_type="access")
    if not payload:
        raise AuthenticationException("Could not validate credentials")

    # Enforce customer scope for storefront routes
    if payload.get("scope") != "customer":
        raise AuthorizationException("Invalid token scope: expected customer")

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

    if request is not None:
        request.state.user_id = user.id

    return user


async def get_current_customer(
    current_user: User = Depends(get_current_storefront_user)
) -> User:
    """
    Dependency to ensure the user has the CUSTOMER role and is linked to a customer record.
    """
    from app.models.enums import UserRole
    if current_user.role != UserRole.CUSTOMER:
        raise AuthorizationException("Access denied: User is not a customer")
    
    if not current_user.customer_id:
        raise AuthorizationException("Access denied: User is not linked to a customer record")
        
    return current_user

async def get_admin_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """
    Dependency to ensure the user has an admin role (OWNER, MANAGER, STAFF)
    and is NOT a CUSTOMER.
    """
    from app.models.enums import UserRole
    if current_user.role == UserRole.CUSTOMER:
        raise AuthorizationException("Access denied: Customers cannot access internal APIs")
    
    return current_user


# --- Rate Limiter Implementation ---
import time
from collections import defaultdict
from fastapi import Request

class InMemoryRateLimiter:
    def __init__(self):
        self.requests = defaultdict(list)

    async def check_limit(self, key: str, max_requests: int, window_seconds: int = 60):
        now = time.time()
        cutoff = now - window_seconds
        self.requests[key] = [t for t in self.requests[key] if t > cutoff]
        if len(self.requests[key]) >= max_requests:
            from fastapi import HTTPException
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded"
            )
        self.requests[key].append(now)

rate_limiter = InMemoryRateLimiter()

def rate_limit(max_requests: int, window_seconds: int = 60):
    async def dependency(request: Request):
        if settings.TESTING:
            return
        client_ip = request.client.host if request.client else "unknown"
        key = f"{request.url.path}:{client_ip}"
        await rate_limiter.check_limit(key, max_requests, window_seconds)
    return dependency
