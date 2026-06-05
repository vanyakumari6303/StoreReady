from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_current_user, get_current_tenant
from app.schemas.store import StoreCreate, StoreResponse
from app.services.store_service import create_store
from app.models.user import User
from app.models.enums import UserRole
from app.models.tenant import Tenant

router = APIRouter()

@router.post("/create", response_model=StoreResponse)
async def create_new_store(
    data: StoreCreate,
    current_user: User = Depends(get_current_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role != UserRole.OWNER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only owners can create stores"
        )
    store = await create_store(db, tenant.id, data)
    return store
