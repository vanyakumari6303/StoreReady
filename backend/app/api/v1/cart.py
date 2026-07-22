import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.cart import CartOut, CartItemCreate, CartItemUpdate, CheckoutRequest
from app.schemas.sales_order import SalesOrderOut
from app.services.cart_service import (
    get_cart,
    add_to_cart,
    update_cart_item,
    remove_cart_item,
    clear_cart,
    checkout,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.get("", response_model=CartOut)
async def read_cart(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_cart(db, tenant.id, current_user.id)


@router.post("/items", response_model=CartOut)
async def add_item_to_cart(
    data: CartItemCreate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await add_to_cart(db, tenant.id, current_user.id, data)


@router.patch("/items/{item_id}", response_model=CartOut)
async def update_item_in_cart(
    item_id: uuid.UUID,
    data: CartItemUpdate,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await update_cart_item(db, tenant.id, current_user.id, item_id, data)


@router.delete("/items/{item_id}", response_model=CartOut)
async def remove_item_from_cart(
    item_id: uuid.UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await remove_cart_item(db, tenant.id, current_user.id, item_id)


@router.delete("", response_model=CartOut)
async def clear_user_cart(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await clear_cart(db, tenant.id, current_user.id)


from app.schemas.cart import CartOut, CartItemCreate, CartItemUpdate, CheckoutRequest, CheckoutResponse

@router.post("/checkout", response_model=CheckoutResponse)
async def checkout_cart(
    data: CheckoutRequest,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await checkout(db, tenant.id, current_user.id, data)
