import uuid
import asyncio
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.models.tenant import Tenant
from app.models.user import User
from app.api.v1.deps import get_current_tenant, get_admin_user
from app.schemas.system import HealthResponse, ReadinessResponse, MetricsResponse, BackupHistoryOut
from app.services.backup_service import BackupService

router = APIRouter()

@router.get("/health", response_model=HealthResponse, summary="Retrieve health status", description="Returns simple status if service is alive.")
async def health_check():
    return {"status": "healthy"}

@router.get("/readiness", response_model=ReadinessResponse, summary="Retrieve readiness status", description="Checks core subsystems: DB connectivity, Job scheduler, and Notification providers.")
async def readiness_check(db: AsyncSession = Depends(get_db)):
    # 1. Check database connectivity
    try:
        await db.execute(text("SELECT 1"))
        db_status = "ok"
    except Exception:
        db_status = "failed"

    # 2. Check scheduler availability
    from app.services.job_scheduler import scheduler
    scheduler_status = "ok" if getattr(scheduler, "_is_started", False) else "failed"

    # 3. Check notification subsystem
    from app.services.notification_service import email_provider
    notification_status = "ok" if email_provider is not None else "failed"

    status_str = "ready"
    if db_status != "ok" or scheduler_status != "ok" or notification_status != "ok":
        status_str = "unready"
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "database": db_status,
                "scheduler": scheduler_status,
                "notifications": notification_status,
                "status": status_str
            }
        )

    return {
        "database": db_status,
        "scheduler": scheduler_status,
        "notifications": notification_status,
        "status": status_str
    }

@router.get("/metrics", response_model=MetricsResponse, summary="Retrieve tenant operational metrics", description="Returns aggregated counts of users, products, orders, payments, shipments, notifications, and active jobs scoped to the current tenant.")
async def metrics_check(
    tenant: Tenant = Depends(get_current_tenant),
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.user import User as UserModel
    from app.models.product import Product
    from app.models.sales_order import SalesOrder
    from app.models.payment import Payment
    from app.models.shipment import Shipment
    from app.models.notification import Notification
    from app.models.job import JobExecution

    queries = [
        select(func.count(UserModel.id)).where(UserModel.tenant_id == tenant.id),
        select(func.count(Product.id)).where(Product.tenant_id == tenant.id),
        select(func.count(SalesOrder.id)).where(SalesOrder.tenant_id == tenant.id),
        select(func.count(Payment.id)).where(Payment.tenant_id == tenant.id),
        select(func.count(Shipment.id)).where(Shipment.tenant_id == tenant.id),
        select(func.count(Notification.id)).where(Notification.tenant_id == tenant.id),
        select(func.count(JobExecution.id)).where(JobExecution.tenant_id == tenant.id, JobExecution.status == "running")
    ]

    counts = []
    for q in queries:
        res = await db.execute(q)
        counts.append(res.scalar() or 0)

    return {
        "total_users": counts[0],
        "total_products": counts[1],
        "total_orders": counts[2],
        "total_payments": counts[3],
        "total_shipments": counts[4],
        "total_notifications": counts[5],
        "active_jobs": counts[6]
    }

@router.post("/backup", response_model=BackupHistoryOut, summary="Trigger database export backup", description="Simulates backup generation, logs in database history, and registers audit logs.")
async def trigger_backup(
    tenant: Tenant = Depends(get_current_tenant),
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db)
):
    backup = await BackupService.trigger_backup(db, tenant.id, backup_type="manual")
    await db.commit()
    return backup

@router.get("/backup/history", response_model=list[BackupHistoryOut], summary="Retrieve backup export history", description="Fetches all metadata history records for simulated backups in the current tenant.")
async def get_backup_history(
    tenant: Tenant = Depends(get_current_tenant),
    current_user: User = Depends(get_admin_user),
    db: AsyncSession = Depends(get_db)
):
    backups = await BackupService.get_backup_history(db, tenant.id)
    return backups








