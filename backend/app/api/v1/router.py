from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.utils.responses import success_response, error_response

api_router = APIRouter()
from app.api.v1 import auth, stores, products, suppliers, dashboard, inventory_transactions
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(stores.router, prefix="/stores", tags=["stores"])
api_router.include_router(products.router, prefix="/products", tags=["products"])
api_router.include_router(suppliers.router, prefix="/suppliers", tags=["suppliers"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["dashboard"])
api_router.include_router(inventory_transactions.router, prefix="/inventory-transactions", tags=["inventory-transactions"])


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
