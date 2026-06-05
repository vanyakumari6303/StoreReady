import uuid
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.store import Store
from app.models.product import Product
from app.models.supplier import Supplier
from app.schemas.dashboard import DashboardSummary


async def get_dashboard_summary(
    db: AsyncSession, tenant_id: uuid.UUID
) -> DashboardSummary:
    stores_count = (
        await db.execute(
            select(func.count(Store.id)).where(Store.tenant_id == tenant_id)
        )
    ).scalar_one()

    products_count = (
        await db.execute(
            select(func.count(Product.id)).where(Product.tenant_id == tenant_id)
        )
    ).scalar_one()

    suppliers_count = (
        await db.execute(
            select(func.count(Supplier.id)).where(Supplier.tenant_id == tenant_id)
        )
    ).scalar_one()

    active_products_count = (
        await db.execute(
            select(func.count(Product.id)).where(
                Product.tenant_id == tenant_id,
                Product.is_active == True,  # noqa: E712
            )
        )
    ).scalar_one()

    low_stock_count = (
        await db.execute(
            select(func.count(Product.id)).where(
                Product.tenant_id == tenant_id,
                Product.stock_quantity <= 10,
            )
        )
    ).scalar_one()

    return DashboardSummary(
        stores=stores_count,
        products=products_count,
        suppliers=suppliers_count,
        active_products=active_products_count,
        low_stock_products=low_stock_count,
    )
