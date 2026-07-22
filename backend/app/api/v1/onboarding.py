from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.api.v1.deps import rate_limit
from app.core.config import settings
from app.schemas.onboarding import OnboardingRequest, OnboardingResponse
from app.services.onboarding_service import create_tenant_with_owner

router = APIRouter()


@router.post(
    "/create-tenant",
    response_model=OnboardingResponse,
    summary="Create a new tenant and owner account",
    description=(
        "Public onboarding endpoint. Creates a new tenant (business), "
        "its first OWNER user, and returns a JWT token. "
        "No X-Tenant-ID header or authentication required. "
        "After onboarding, use the returned tenant_id as X-Tenant-ID "
        "and access_token as Bearer token for all subsequent API calls."
    ),
    dependencies=[Depends(rate_limit(
        settings.RATE_LIMIT_LOGIN_MAX,
        settings.RATE_LIMIT_LOGIN_WINDOW
    ))],
)
async def create_tenant(
    data: OnboardingRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Bootstraps a new business on StoreReady:
    1. Creates the tenant record
    2. Creates the OWNER user
    3. Logs the onboarding event
    4. Returns tenant_id, slug, owner_user_id, and JWT

    No store is created during onboarding. The owner should use
    the Store APIs to create their first store after signing in.
    """
    return await create_tenant_with_owner(db, data)
