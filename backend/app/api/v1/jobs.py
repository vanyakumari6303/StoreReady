import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.session import get_db
from app.models.user import User
from app.models.tenant import Tenant
from app.models.job import JobExecution
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.job import JobOut, JobExecutionOut
from app.services.job_scheduler import run_job_manually, JOB_LOGIC_MAPPING
from app.services.audit_log_service import create_audit_log

router = APIRouter()

DEFINED_JOBS = [
    {
        "name": "payment_expiration",
        "schedule": "Every 15 minutes",
        "description": "Finds SalesOrders in PENDING_PAYMENT older than 15 minutes, cancels them and restores inventory."
    },
    {
        "name": "notification_retry",
        "schedule": "Every 5 minutes",
        "description": "Retries failed notifications up to 3 times."
    },
    {
        "name": "shipment_monitoring",
        "schedule": "Every 30 minutes",
        "description": "Polls active shipments, progresses their statuses, generates events, and updates order states."
    },
    {
        "name": "inventory_health",
        "schedule": "Daily",
        "description": "Generates low stock/out of stock alerts and triggers staff notifications for all products."
    }
]

@router.get("/", response_model=List[JobOut])
async def list_jobs(
    current_user: User = Depends(get_admin_user)
):
    """
    Returns list of defined scheduled jobs in the system.
    """
    return DEFINED_JOBS

@router.get("/history", response_model=List[JobExecutionOut])
async def get_history(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Returns the execution history of background jobs for the current tenant.
    """
    result = await db.execute(
        select(JobExecution)
        .where(JobExecution.tenant_id == tenant.id)
        .order_by(JobExecution.started_at.desc())
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()

@router.post("/run/{job_name}", response_model=JobExecutionOut)
async def trigger_job(
    job_name: str,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Triggers execution of the specified job immediately for the tenant.
    """
    if job_name not in JOB_LOGIC_MAPPING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Job {job_name} not found"
        )

    # Log manual job start
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action="job_started",
        entity_type="job",
        details={"job_name": job_name, "mode": "manual"}
    )
    await db.commit()

    # Run job
    execution = await run_job_manually(job_name, tenant.id)

    # Fetch updated details to return
    res = await db.execute(
        select(JobExecution).where(JobExecution.id == execution.id)
    )
    db_execution = res.scalar_one()

    # Log manual job completion status
    audit_action = "job_completed" if db_execution.status == "success" else "job_failed"
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action=audit_action,
        entity_type="job",
        details={
            "job_name": job_name,
            "mode": "manual",
            "execution_id": str(db_execution.id),
            "error": db_execution.error_message
        }
    )
    await db.commit()

    return db_execution

@router.post("/retry/{execution_id}", response_model=JobExecutionOut)
async def retry_job_execution(
    execution_id: uuid.UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    """
    Retries a failed job execution for the current tenant.
    """
    res = await db.execute(
        select(JobExecution).where(
            JobExecution.id == execution_id,
            JobExecution.tenant_id == tenant.id
        )
    )
    execution = res.scalar_one_or_none()

    if not execution:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job execution not found"
        )

    if execution.status != "failed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot retry execution in status '{execution.status}'. Only failed executions can be retried."
        )

    # Log manual job retry
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action="job_retried",
        entity_type="job",
        details={"job_name": execution.job_name, "mode": "retry", "execution_id": str(execution_id)}
    )
    await db.commit()

    # Re-run job
    new_execution = await run_job_manually(execution.job_name, tenant.id)

    # Fetch updated details to return
    res2 = await db.execute(
        select(JobExecution).where(JobExecution.id == new_execution.id)
    )
    db_execution = res2.scalar_one()

    # Log final outcome
    audit_action = "job_completed" if db_execution.status == "success" else "job_failed"
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=current_user.id,
        action=audit_action,
        entity_type="job",
        details={
            "job_name": execution.job_name,
            "mode": "retry",
            "execution_id": str(db_execution.id),
            "error": db_execution.error_message
        }
    )
    await db.commit()

    return db_execution
