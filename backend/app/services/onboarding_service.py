import re
import uuid
import logging
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.tenant import Tenant, TenantCategory
from app.models.user import User
from app.models.enums import UserRole
from app.core.security import get_password_hash, create_access_token, create_refresh_token
from app.core.exceptions import APIException
from app.schemas.onboarding import OnboardingRequest, OnboardingResponse
from app.database import base  # noqa: F401

logger = logging.getLogger("app.services.onboarding")


def _slugify(name: str) -> str:
    """
    Convert a business name into a URL-safe slug.
    'My Awesome Bakery!' → 'my-awesome-bakery'
    """
    slug = name.lower().strip()
    slug = re.sub(r"[^\w\s-]", "", slug)       # Remove special chars
    slug = re.sub(r"[\s_]+", "-", slug)         # Replace spaces/underscores with hyphens
    slug = re.sub(r"-+", "-", slug)             # Collapse multiple hyphens
    slug = slug.strip("-")                      # Trim leading/trailing hyphens
    return slug


async def _ensure_unique_slug(db: AsyncSession, base_slug: str) -> str:
    """
    Check if slug exists; if so, append -1, -2, etc. until unique.
    """
    slug = base_slug
    counter = 0

    while True:
        result = await db.execute(
            select(func.count()).select_from(Tenant).where(Tenant.slug == slug)
        )
        count = result.scalar_one()

        if count == 0:
            return slug

        counter += 1
        slug = f"{base_slug}-{counter}"


async def create_tenant_with_owner(
    db: AsyncSession,
    data: OnboardingRequest,
) -> OnboardingResponse:
    """
    Creates a new tenant and its first OWNER user in a single transaction.
    Returns tenant details + JWT token.

    No store is created — the user creates their store(s) via Store APIs after onboarding.
    """
    # 1. Generate unique slug
    base_slug = _slugify(data.business_name)
    if not base_slug:
        raise APIException(
            status_code=400,
            message="Business name must contain at least one alphanumeric character",
            error_code="INVALID_BUSINESS_NAME",
        )

    slug = await _ensure_unique_slug(db, base_slug)

    # 2. Check if email is already used within any tenant (global uniqueness for owners)
    existing_email = await db.execute(
        select(func.count()).select_from(User).where(User.email == data.owner_email)
    )
    if existing_email.scalar_one() > 0:
        raise APIException(
            status_code=409,
            message="An account with this email already exists",
            error_code="EMAIL_ALREADY_EXISTS",
        )

    # 3. Resolve category enum
    try:
        category_enum = TenantCategory(data.category.upper())
    except ValueError:
        raise APIException(
            status_code=422,
            message=f"Invalid category: {data.category}",
            error_code="INVALID_CATEGORY",
        )

    # 4. Create tenant
    tenant = Tenant(
        name=data.business_name.strip(),
        slug=slug,
        category=category_enum,
        is_active=True,
    )
    db.add(tenant)
    await db.flush()  # Get tenant.id without committing

    # 5. Create OWNER user
    owner = User(
        tenant_id=tenant.id,
        full_name=data.owner_name.strip(),
        email=data.owner_email,
        hashed_password=get_password_hash(data.owner_password),
        role=UserRole.OWNER,
        is_active=True,
    )
    db.add(owner)
    await db.flush()  # Get owner.id without committing

    # 6. Create audit log entry
    from app.services.audit_log_service import create_audit_log
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=owner.id,
        action="tenant_onboarded",
        entity_type="tenant",
        entity_id=tenant.id,
        details={
            "business_name": tenant.name,
            "slug": tenant.slug,
            "category": tenant.category.value if hasattr(tenant.category, 'value') else str(tenant.category),
            "owner_email": owner.email,
        }
    )

    # 7. Generate JWT token
    access_token = create_access_token(
        user_id=str(owner.id),
        tenant_id=str(tenant.id),
    )
    refresh_token = create_refresh_token(
        user_id=str(owner.id),
        tenant_id=str(tenant.id),
    )

    logger.info(
        f"Tenant onboarded: name={tenant.name} slug={tenant.slug} "
        f"owner={owner.email} tenant_id={tenant.id}"
    )

    return OnboardingResponse(
        tenant_id=tenant.id,
        tenant_slug=tenant.slug,
        owner_user_id=owner.id,
        access_token=access_token,
        refresh_token=refresh_token,
    )
