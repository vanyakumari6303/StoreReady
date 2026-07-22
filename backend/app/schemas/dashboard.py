import uuid
from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict
from app.schemas.analytics import TopSellingProductOut, LowStockProductOut


# Preserved for backwards compatibility with existing dashboard tests
class DashboardSummary(BaseModel):
    stores: int
    products: int
    suppliers: int
    active_products: int
    low_stock_products: int


class DashboardKPIOut(BaseModel):
    total_products: int
    inventory_value: Decimal
    total_customers: int
    total_suppliers: int
    low_stock_count: int
    pending_purchase_orders: int
    pending_sales_orders: int
    total_revenue: Decimal
    monthly_revenue: Decimal
    today_revenue: Decimal
    open_alert_count: int = 0
    critical_alert_count: int = 0
    out_of_stock_count: int = 0
    orders_today: int = 0
    processing_orders: int = 0
    shipped_orders: int = 0
    delivered_orders: int = 0
    total_active_shipments: int = 0
    pending_shipments: int = 0
    in_transit_shipments: int = 0
    out_for_delivery_shipments: int = 0
    returned_shipments: int = 0
    average_delivery_days: float = 0.0
    delivery_success_rate: float = 0.0
    on_time_delivery_rate: float = 0.0
    notifications_sent: int = 0
    notifications_failed: int = 0
    notifications_pending: int = 0
    active_jobs: int = 0
    failed_jobs: int = 0
    completed_jobs_last_24h: int = 0

    model_config = ConfigDict(from_attributes=True)


class RecentActivityOut(BaseModel):
    id: uuid.UUID
    action: str
    entity_type: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardOut(BaseModel):
    kpis: DashboardKPIOut
    recent_activity: list[RecentActivityOut]
    top_selling_products: list[TopSellingProductOut]
    low_stock_products: list[LowStockProductOut]

    model_config = ConfigDict(from_attributes=True)
