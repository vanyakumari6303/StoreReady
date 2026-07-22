import uuid
from decimal import Decimal
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.product import Product
from app.models.sales_order import SalesOrder
from app.models.sales_order_item import SalesOrderItem
from app.models.enums import SalesOrderStatus
from app.schemas.analytics import (
    InventoryValuationOut,
    LowStockProductOut,
    TopSellingProductOut,
    RevenueSummaryOut,
    DashboardAnalyticsOut,
)


async def get_inventory_valuation(
    db: AsyncSession, tenant_id: uuid.UUID
) -> InventoryValuationOut:
    result = await db.execute(
        select(
            func.count(Product.id).label("total_products"),
            func.coalesce(func.sum(Product.stock_quantity), 0).label("total_stock_units"),
            func.coalesce(
                func.sum(Product.stock_quantity * func.coalesce(Product.price, Decimal("0.00"))),
                Decimal("0.00"),
            ).label("inventory_value"),
        ).where(Product.tenant_id == tenant_id)
    )
    row = result.fetchone()

    if row is None:
        return InventoryValuationOut(
            total_products=0,
            total_stock_units=0,
            inventory_value=Decimal("0.00"),
        )

    total_products = row[0]
    total_stock_units = row[1]
    inventory_value = Decimal(str(row[2]))

    return InventoryValuationOut(
        total_products=total_products,
        total_stock_units=total_stock_units,
        inventory_value=inventory_value,
    )


async def get_low_stock_products(
    db: AsyncSession, tenant_id: uuid.UUID
) -> list[LowStockProductOut]:
    result = await db.execute(
        select(
            Product.id.label("product_id"),
            Product.name.label("product_name"),
            Product.stock_quantity.label("stock_quantity"),
        )
        .where(Product.tenant_id == tenant_id, Product.stock_quantity <= 10)
        .order_by(Product.stock_quantity.asc())
    )
    return [
        LowStockProductOut(
            product_id=r[0],
            product_name=r[1],
            stock_quantity=r[2],
        )
        for r in result.all()
    ]


async def get_top_selling_products(
    db: AsyncSession, tenant_id: uuid.UUID, limit: int = 10
) -> list[TopSellingProductOut]:
    from app.models.payment import Payment
    from app.models.enums import PaymentStatus

    result = await db.execute(
        select(
            Product.id.label("product_id"),
            Product.name.label("product_name"),
            func.coalesce(func.sum(SalesOrderItem.quantity), 0).label("units_sold"),
        )
        .join(SalesOrderItem, Product.id == SalesOrderItem.product_id)
        .join(SalesOrder, SalesOrderItem.sales_order_id == SalesOrder.id)
        .outerjoin(Payment, SalesOrder.id == Payment.sales_order_id)
        .where(
            Product.tenant_id == tenant_id,
            SalesOrder.tenant_id == tenant_id,
            # TODO: Remove legacy SalesOrder.status == COMPLETED fallback after historical data migration
            (Payment.status == PaymentStatus.COMPLETED) | (SalesOrder.status == SalesOrderStatus.COMPLETED),
        )
        .group_by(Product.id, Product.name)
        .order_by(func.sum(SalesOrderItem.quantity).desc())
        .limit(limit)
    )
    return [
        TopSellingProductOut(
            product_id=r[0],
            product_name=r[1],
            units_sold=r[2],
        )
        for r in result.all()
    ]


async def get_revenue_summary(
    db: AsyncSession, tenant_id: uuid.UUID
) -> RevenueSummaryOut:
    from app.models.payment import Payment
    from app.models.enums import PaymentStatus

    result = await db.execute(
        select(
            func.count(SalesOrder.id).label("total_orders"),
            func.coalesce(func.sum(SalesOrder.total_amount), Decimal("0.00")).label("total_revenue"),
            func.coalesce(func.avg(SalesOrder.total_amount), Decimal("0.00")).label("average_order_value"),
        )
        .outerjoin(Payment, SalesOrder.id == Payment.sales_order_id)
        .where(
            SalesOrder.tenant_id == tenant_id,
            # TODO: Remove legacy SalesOrder.status == COMPLETED fallback after historical data migration
            (Payment.status == PaymentStatus.COMPLETED) | (SalesOrder.status == SalesOrderStatus.COMPLETED),
        )
    )
    row = result.fetchone()

    total_orders = row[0]
    total_revenue = Decimal(str(row[1]))
    average_order_value = Decimal(str(row[2])).quantize(Decimal("0.01"))

    return RevenueSummaryOut(
        total_orders=total_orders,
        total_revenue=total_revenue,
        average_order_value=average_order_value,
    )


async def get_dashboard_analytics(
    db: AsyncSession, tenant_id: uuid.UUID
) -> DashboardAnalyticsOut:
    inventory_summary = await get_inventory_valuation(db, tenant_id)
    revenue_summary = await get_revenue_summary(db, tenant_id)
    low_stock_products = await get_low_stock_products(db, tenant_id)
    top_selling_products = await get_top_selling_products(db, tenant_id, limit=10)

    return DashboardAnalyticsOut(
        inventory_summary=inventory_summary,
        revenue_summary=revenue_summary,
        low_stock_products=low_stock_products,
        top_selling_products=top_selling_products,
    )
