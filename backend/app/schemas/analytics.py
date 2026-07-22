from decimal import Decimal
from uuid import UUID
from pydantic import BaseModel, ConfigDict


class InventoryValuationOut(BaseModel):
    total_products: int
    total_stock_units: int
    inventory_value: Decimal

    model_config = ConfigDict(from_attributes=True)


class LowStockProductOut(BaseModel):
    product_id: UUID
    product_name: str
    stock_quantity: int

    model_config = ConfigDict(from_attributes=True)


class TopSellingProductOut(BaseModel):
    product_id: UUID
    product_name: str
    units_sold: int

    model_config = ConfigDict(from_attributes=True)


class RevenueSummaryOut(BaseModel):
    total_orders: int
    total_revenue: Decimal
    average_order_value: Decimal

    model_config = ConfigDict(from_attributes=True)


class DashboardAnalyticsOut(BaseModel):
    inventory_summary: InventoryValuationOut
    revenue_summary: RevenueSummaryOut
    low_stock_products: list[LowStockProductOut]
    top_selling_products: list[TopSellingProductOut]

    model_config = ConfigDict(from_attributes=True)
