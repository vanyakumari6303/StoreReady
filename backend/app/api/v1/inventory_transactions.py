from uuid import UUID
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.inventory_transaction import (
    InventoryTransactionCreate,
    InventoryTransactionOut,
)
from app.services.inventory_transaction_service import (
    create_transaction,
    list_transactions,
    get_transaction,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=InventoryTransactionOut)
async def create_inventory_transaction(
    data: InventoryTransactionCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await create_transaction(db, tenant.id, data, current_user.id)


@router.get("/", response_model=list[InventoryTransactionOut])
async def list_inventory_transactions(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await list_transactions(db, tenant.id)


@router.get("/{transaction_id}", response_model=InventoryTransactionOut)
async def get_inventory_transaction(
    transaction_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_transaction(db, tenant.id, transaction_id)
