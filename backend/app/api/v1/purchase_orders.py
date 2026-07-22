from uuid import UUID
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.purchase_order import PurchaseOrderCreate, PurchaseOrderOut
from app.services import purchase_order_service
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.post("/", response_model=PurchaseOrderOut)
async def create_purchase_order(
    data: PurchaseOrderCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await purchase_order_service.create_purchase_order(db, tenant.id, data, current_user.id)


@router.get("/", response_model=list[PurchaseOrderOut])
async def list_purchase_orders(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await purchase_order_service.list_purchase_orders(db, tenant.id)


@router.get("/{purchase_order_id}", response_model=PurchaseOrderOut)
async def get_purchase_order(
    purchase_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await purchase_order_service.get_purchase_order(
        db, tenant.id, purchase_order_id
    )


@router.post("/{purchase_order_id}/receive", response_model=PurchaseOrderOut)
async def receive_purchase_order(
    purchase_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await purchase_order_service.receive_purchase_order(
        db, tenant.id, purchase_order_id, current_user.id
    )


@router.post("/{purchase_order_id}/cancel", response_model=PurchaseOrderOut)
async def cancel_purchase_order(
    purchase_order_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await purchase_order_service.cancel_purchase_order(
        db, tenant.id, purchase_order_id, current_user.id
    )
