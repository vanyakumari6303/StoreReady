import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.store import Store
from app.models.product import Product
from app.models.supplier import Supplier
from app.models.customer import Customer
from app.models.purchase_order import PurchaseOrder
from app.models.sales_order import SalesOrder
from app.models.audit_log import AuditLog
from app.models.alert import Alert
from app.models.enums import PurchaseOrderStatus, SalesOrderStatus, AlertStatus, AlertSeverity, AlertType, ShipmentStatus
from app.models.shipment import Shipment
from app.schemas.dashboard import DashboardKPIOut, RecentActivityOut, DashboardOut, DashboardSummary

# Reuse analytics helper service aggregates
from app.services.analytics_service import get_top_selling_products, get_low_stock_products


async def get_dashboard_summary_old(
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


async def get_dashboard_summary(
    db: AsyncSession, tenant_id: uuid.UUID
) -> DashboardOut:
    # 1. Date thresholds for time-scoped revenue (UTC timezone-naive to match SalesOrder.completed_at)
    from datetime import timedelta
    from app.models.payment import Payment
    from app.models.enums import PaymentStatus, NotificationStatus
    from app.models.notification import Notification
    from app.models.job import JobExecution

    now = datetime.now(timezone.utc)
    start_of_month = datetime(now.year, now.month, 1)
    start_of_today = datetime(now.year, now.month, now.day)
    cutoff_24h = datetime.now(timezone.utc) - timedelta(hours=24)

    # Dialect-specific average delivery days subquery
    is_postgresql = True
    if db.bind is not None:
        is_postgresql = db.bind.dialect.name == "postgresql"
    else:
        try:
            bind = db.get_bind()
            if bind is not None:
                is_postgresql = bind.dialect.name == "postgresql"
        except Exception:
            from app.core.config import settings
            if settings.TESTING or "sqlite" in settings.DATABASE_URL:
                is_postgresql = False

    if is_postgresql:
        avg_sub = select(
            func.coalesce(
                func.avg(func.extract('epoch', Shipment.delivered_at - Shipment.shipped_at)) / 86400.0,
                0.0
            )
        ).where(
            Shipment.tenant_id == tenant_id,
            Shipment.delivered_at.isnot(None),
            Shipment.shipped_at.isnot(None)
        ).scalar_subquery()
    else:
        avg_sub = select(
            func.coalesce(
                func.avg(func.julianday(Shipment.delivered_at) - func.julianday(Shipment.shipped_at)),
                0.0
            )
        ).where(
            Shipment.tenant_id == tenant_id,
            Shipment.delivered_at.isnot(None),
            Shipment.shipped_at.isnot(None)
        ).scalar_subquery()

    # Consolidate all 32 queries into a single select statement
    stmt = select(
        select(func.count(Product.id)).where(Product.tenant_id == tenant_id).scalar_subquery().label("total_products"),
        
        select(
            func.coalesce(
                func.sum(Product.stock_quantity * func.coalesce(Product.price, Decimal("0.00"))),
                Decimal("0.00"),
            )
        ).where(Product.tenant_id == tenant_id).scalar_subquery().label("inventory_value"),
        
        select(func.count(Customer.id)).where(
            Customer.tenant_id == tenant_id,
            Customer.is_active == True
        ).scalar_subquery().label("total_customers"),
        
        select(func.count(Supplier.id)).where(Supplier.tenant_id == tenant_id).scalar_subquery().label("total_suppliers"),
        
        select(func.count(Product.id)).where(
            Product.tenant_id == tenant_id,
            Product.stock_quantity <= 10,
        ).scalar_subquery().label("low_stock_count"),
        
        select(func.count(PurchaseOrder.id)).where(
            PurchaseOrder.tenant_id == tenant_id,
            PurchaseOrder.status == PurchaseOrderStatus.PENDING,
        ).scalar_subquery().label("pending_purchase_orders"),
        
        select(func.count(SalesOrder.id)).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.status == SalesOrderStatus.PENDING,
        ).scalar_subquery().label("pending_sales_orders"),
        
        select(
            func.coalesce(
                func.sum(SalesOrder.total_amount),
                Decimal("0.00"),
            )
        )
        .outerjoin(Payment, SalesOrder.id == Payment.sales_order_id)
        .where(
            SalesOrder.tenant_id == tenant_id,
            (Payment.status == PaymentStatus.COMPLETED) | (SalesOrder.status == SalesOrderStatus.COMPLETED),
        ).scalar_subquery().label("total_revenue"),
        
        select(
            func.coalesce(
                func.sum(SalesOrder.total_amount),
                Decimal("0.00"),
            )
        )
        .outerjoin(Payment, SalesOrder.id == Payment.sales_order_id)
        .where(
            SalesOrder.tenant_id == tenant_id,
            (Payment.status == PaymentStatus.COMPLETED) | (SalesOrder.status == SalesOrderStatus.COMPLETED),
            SalesOrder.completed_at >= start_of_month,
        ).scalar_subquery().label("monthly_revenue"),
        
        select(
            func.coalesce(
                func.sum(SalesOrder.total_amount),
                Decimal("0.00"),
            )
        )
        .outerjoin(Payment, SalesOrder.id == Payment.sales_order_id)
        .where(
            SalesOrder.tenant_id == tenant_id,
            (Payment.status == PaymentStatus.COMPLETED) | (SalesOrder.status == SalesOrderStatus.COMPLETED),
            SalesOrder.completed_at >= start_of_today,
        ).scalar_subquery().label("today_revenue"),
        
        select(func.count(Alert.id)).where(
            Alert.tenant_id == tenant_id,
            Alert.status == AlertStatus.OPEN,
        ).scalar_subquery().label("open_alert_count"),
        
        select(func.count(Alert.id)).where(
            Alert.tenant_id == tenant_id,
            Alert.status == AlertStatus.OPEN,
            Alert.severity == AlertSeverity.CRITICAL,
        ).scalar_subquery().label("critical_alert_count"),
        
        select(func.count(Alert.id)).where(
            Alert.tenant_id == tenant_id,
            Alert.status == AlertStatus.OPEN,
            Alert.alert_type == AlertType.OUT_OF_STOCK,
        ).scalar_subquery().label("out_of_stock_count"),
        
        select(func.count(SalesOrder.id)).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.created_at >= start_of_today,
        ).scalar_subquery().label("orders_today"),
        
        select(func.count(SalesOrder.id)).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.status == SalesOrderStatus.PROCESSING,
        ).scalar_subquery().label("processing_orders"),
        
        select(func.count(SalesOrder.id)).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.status == SalesOrderStatus.SHIPPED,
        ).scalar_subquery().label("shipped_orders"),
        
        select(func.count(SalesOrder.id)).where(
            SalesOrder.tenant_id == tenant_id,
            SalesOrder.status == SalesOrderStatus.DELIVERED,
        ).scalar_subquery().label("delivered_orders"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status.notin_([ShipmentStatus.DELIVERED, ShipmentStatus.RETURNED, ShipmentStatus.FAILED_DELIVERY])
        ).scalar_subquery().label("total_active_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.PENDING
        ).scalar_subquery().label("pending_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.IN_TRANSIT
        ).scalar_subquery().label("in_transit_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.OUT_FOR_DELIVERY
        ).scalar_subquery().label("out_for_delivery_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.RETURNED
        ).scalar_subquery().label("returned_shipments"),
        
        avg_sub.label("average_delivery_days"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.DELIVERED
        ).scalar_subquery().label("delivered_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id
        ).scalar_subquery().label("total_shipments"),
        
        select(func.count(Shipment.id)).where(
            Shipment.tenant_id == tenant_id,
            Shipment.status == ShipmentStatus.DELIVERED,
            Shipment.delivered_at <= Shipment.estimated_delivery_at
        ).scalar_subquery().label("on_time_shipments"),
        
        select(func.count(Notification.id)).where(
            Notification.tenant_id == tenant_id,
            Notification.status == NotificationStatus.SENT
        ).scalar_subquery().label("notifications_sent"),
        
        select(func.count(Notification.id)).where(
            Notification.tenant_id == tenant_id,
            Notification.status == NotificationStatus.FAILED
        ).scalar_subquery().label("notifications_failed"),
        
        select(func.count(Notification.id)).where(
            Notification.tenant_id == tenant_id,
            Notification.status == NotificationStatus.PENDING
        ).scalar_subquery().label("notifications_pending"),
        
        select(func.count(JobExecution.id)).where(
            JobExecution.tenant_id == tenant_id,
            JobExecution.status == "running"
        ).scalar_subquery().label("active_jobs"),
        
        select(func.count(JobExecution.id)).where(
            JobExecution.tenant_id == tenant_id,
            JobExecution.status == "failed"
        ).scalar_subquery().label("failed_jobs"),
        
        select(func.count(JobExecution.id)).where(
            JobExecution.tenant_id == tenant_id,
            JobExecution.status == "success",
            JobExecution.completed_at >= cutoff_24h
        ).scalar_subquery().label("completed_jobs_last_24h")
    )

    res = await db.execute(stmt)
    row = res.fetchone()

    if row is None:
        # Return empty/default DashboardOut
        empty_kpis = DashboardKPIOut(
            total_products=0,
            inventory_value=Decimal("0.00"),
            total_customers=0,
            total_suppliers=0,
            low_stock_count=0,
            pending_purchase_orders=0,
            pending_sales_orders=0,
            total_revenue=Decimal("0.00"),
            monthly_revenue=Decimal("0.00"),
            today_revenue=Decimal("0.00"),
            open_alert_count=0,
            critical_alert_count=0,
            out_of_stock_count=0,
            orders_today=0,
            processing_orders=0,
            shipped_orders=0,
            delivered_orders=0,
            total_active_shipments=0,
            pending_shipments=0,
            in_transit_shipments=0,
            out_for_delivery_shipments=0,
            returned_shipments=0,
            average_delivery_days=0.0,
            delivery_success_rate=0.0,
            on_time_delivery_rate=0.0,
            notifications_sent=0,
            notifications_failed=0,
            notifications_pending=0,
            active_jobs=0,
            failed_jobs=0,
            completed_jobs_last_24h=0,
        )
        return DashboardOut(
            kpis=empty_kpis,
            recent_activity=[],
            top_selling_products=[],
            low_stock_products=[],
        )

    products_count = row.total_products
    inventory_val = row.inventory_value
    customers_count = row.total_customers
    suppliers_count = row.total_suppliers
    low_stock_count = row.low_stock_count
    pending_po_count = row.pending_purchase_orders
    pending_so_count = row.pending_sales_orders
    total_revenue = row.total_revenue
    monthly_revenue = row.monthly_revenue
    today_revenue = row.today_revenue
    open_alert_count = row.open_alert_count
    critical_alert_count = row.critical_alert_count
    out_of_stock_alert_count = row.out_of_stock_count
    orders_today = row.orders_today
    processing_orders = row.processing_orders
    shipped_orders = row.shipped_orders
    delivered_orders = row.delivered_orders
    total_active_shipments = row.total_active_shipments
    pending_shipments = row.pending_shipments
    in_transit_shipments = row.in_transit_shipments
    out_for_delivery_shipments = row.out_for_delivery_shipments
    returned_shipments = row.returned_shipments
    average_delivery_days = float(row.average_delivery_days or 0.0)
    delivered_shipments = row.delivered_shipments
    total_shipments = row.total_shipments
    on_time_shipments = row.on_time_shipments

    delivery_success_rate = (delivered_shipments / total_shipments) * 100.0 if total_shipments > 0 else 0.0
    on_time_delivery_rate = (on_time_shipments / delivered_shipments) * 100.0 if delivered_shipments > 0 else 0.0

    notifications_sent_count = row.notifications_sent
    notifications_failed_count = row.notifications_failed
    notifications_pending_count = row.notifications_pending
    active_jobs_count = row.active_jobs
    failed_jobs_count = row.failed_jobs
    completed_jobs_count = row.completed_jobs_last_24h

    # Compile KPIs
    kpis = DashboardKPIOut(
        total_products=products_count,
        inventory_value=inventory_val,
        total_customers=customers_count,
        total_suppliers=suppliers_count,
        low_stock_count=low_stock_count,
        pending_purchase_orders=pending_po_count,
        pending_sales_orders=pending_so_count,
        total_revenue=total_revenue,
        monthly_revenue=monthly_revenue,
        today_revenue=today_revenue,
        open_alert_count=open_alert_count,
        critical_alert_count=critical_alert_count,
        out_of_stock_count=out_of_stock_alert_count,
        orders_today=orders_today,
        processing_orders=processing_orders,
        shipped_orders=shipped_orders,
        delivered_orders=delivered_orders,
        total_active_shipments=total_active_shipments,
        pending_shipments=pending_shipments,
        in_transit_shipments=in_transit_shipments,
        out_for_delivery_shipments=out_for_delivery_shipments,
        returned_shipments=returned_shipments,
        average_delivery_days=average_delivery_days,
        delivery_success_rate=delivery_success_rate,
        on_time_delivery_rate=on_time_delivery_rate,
        notifications_sent=notifications_sent_count,
        notifications_failed=notifications_failed_count,
        notifications_pending=notifications_pending_count,
        active_jobs=active_jobs_count,
        failed_jobs=failed_jobs_count,
        completed_jobs_last_24h=completed_jobs_count,
    )

    # 13. Recent Activities (last 20 AuditLog records ordered by created_at DESC)
    activity_res = await db.execute(
        select(AuditLog)
        .where(AuditLog.tenant_id == tenant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(20)
    )
    recent_activity = [
        RecentActivityOut(
            id=log.id,
            action=log.action,
            entity_type=log.entity_type,
            created_at=log.created_at,
        )
        for log in activity_res.scalars().all()
    ]

    # 13. Top Selling and Low Stock Products (reusing existing analytics logic)
    top_selling_products = await get_top_selling_products(db, tenant_id, limit=10)
    low_stock_products = await get_low_stock_products(db, tenant_id)

    return DashboardOut(
        kpis=kpis,
        recent_activity=recent_activity,
        top_selling_products=top_selling_products,
        low_stock_products=low_stock_products,
    )
