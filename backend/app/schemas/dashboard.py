from pydantic import BaseModel


class DashboardSummary(BaseModel):
    stores: int
    products: int
    suppliers: int
    active_products: int
    low_stock_products: int
