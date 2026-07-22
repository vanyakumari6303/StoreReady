from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.analytics import (
    InventoryValuationOut,
    LowStockProductOut,
    TopSellingProductOut,
    RevenueSummaryOut,
    DashboardAnalyticsOut,
)
from app.services.analytics_service import (
    get_inventory_valuation,
    get_low_stock_products,
    get_top_selling_products,
    get_revenue_summary,
    get_dashboard_analytics,
)
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.get("/inventory-valuation", response_model=InventoryValuationOut)
async def read_inventory_valuation(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_inventory_valuation(db, tenant.id)


@router.get("/low-stock", response_model=list[LowStockProductOut])
async def read_low_stock_products(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_low_stock_products(db, tenant.id)


@router.get("/top-selling", response_model=list[TopSellingProductOut])
async def read_top_selling_products(
    limit: int = Query(default=10, ge=1, description="Number of top products to return"),
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_top_selling_products(db, tenant.id, limit=limit)


@router.get("/revenue-summary", response_model=RevenueSummaryOut)
async def read_revenue_summary(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_revenue_summary(db, tenant.id)


@router.get("/dashboard", response_model=DashboardAnalyticsOut)
async def read_dashboard_analytics(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_dashboard_analytics(db, tenant.id)
