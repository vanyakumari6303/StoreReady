from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.utils.responses import success_response, error_response

from app.api.v1 import (
    analytics,
    alerts,
    auth,
    audit_logs,
    cart,
    channels,
    customer_portal,
    customers,
    dashboard,
    inventory_transactions,
    onboarding,
    orders,
    payments,
    products,
    purchase_orders,
    sales_orders,
    shipments,
    stores,
    suppliers,
    notifications,
    jobs,
    system,
    voice,
    whatsapp,
    integrations,
    storefront,
)


api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(stores.router, prefix="/stores", tags=["Stores"])
api_router.include_router(products.router, prefix="/products", tags=["Products"])
api_router.include_router(suppliers.router, prefix="/suppliers", tags=["Suppliers"])
api_router.include_router(customers.router, prefix="/customers", tags=["Customers"])
api_router.include_router(purchase_orders.router, prefix="/purchase-orders", tags=["Purchase Orders"])
api_router.include_router(sales_orders.router, prefix="/sales-orders", tags=["Sales Orders"])
api_router.include_router(orders.router, prefix="/orders", tags=["Orders"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(inventory_transactions.router, prefix="/inventory-transactions", tags=["inventory-transactions"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
api_router.include_router(audit_logs.router, prefix="/audit-logs", tags=["audit-logs"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["alerts"])
api_router.include_router(cart.router, prefix="/cart", tags=["cart"])
api_router.include_router(channels.router, prefix="/channels", tags=["Channels"])
api_router.include_router(customer_portal.router, prefix="/customer-portal", tags=["customer-portal"])
api_router.include_router(payments.router, prefix="/payments", tags=["payments"])
api_router.include_router(shipments.router, prefix="/shipments", tags=["shipments"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["notifications"])
api_router.include_router(jobs.router, prefix="/jobs", tags=["jobs"])
api_router.include_router(system.router, prefix="/system", tags=["System"])
api_router.include_router(onboarding.router, prefix="/onboarding", tags=["Onboarding"])
api_router.include_router(voice.router, prefix="/voice", tags=["Voice"])
api_router.include_router(whatsapp.router, prefix="/whatsapp", tags=["WhatsApp"])
api_router.include_router(integrations.router, prefix="/integrations", tags=["Integrations"])
api_router.include_router(storefront.router, prefix="/storefront", tags=["Storefront"])



@api_router.get("/health", tags=["health"])
async def api_health_check(db: AsyncSession = Depends(get_db)):
    """
    Versioned health check endpoint.
    Performs a 'SELECT 1' query on the database to check connectivity.
    """
    try:
        await db.execute(text("SELECT 1"))
        return success_response(
            data={"status": "healthy", "database": "connected"}
        )
    except Exception as e:
        return error_response(
            message=f"Database connection failed: {str(e)}",
            error_code="DATABASE_UNHEALTHY",
            status_code=500,
        )
