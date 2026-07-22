import logging
import uuid
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.audit_log import AuditLog

logger = logging.getLogger("app.services.audit_log_service")


async def create_audit_log(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    user_id: uuid.UUID | None,
    action: str,
    entity_type: str,
    entity_id: uuid.UUID | None = None,
    details: dict | None = None,
    retention_exempt: bool | None = None,
) -> AuditLog | None:
    """
    Creates an audit log inside a nested transaction savepoint.
    If the audit log insert fails, it will roll back only the savepoint,
    allowing the outer transaction (the main business action) to succeed.
    """
    if retention_exempt is None:
        retention_exempt = False
        if action == "login_success":
            retention_exempt = True
        elif action == "complete" and entity_type == "sales_order":
            retention_exempt = True
        elif action == "receive" and entity_type == "purchase_order":
            retention_exempt = True

    # Map placeholder system UUID (uuid.UUID(int=0)) or None to None to avoid foreign key errors on nullable user_id column
    db_user_id = None if (user_id is None or user_id == uuid.UUID(int=0)) else user_id

    try:
        # Create a savepoint to isolate database insert failures
        async with db.begin_nested():
            audit_log = AuditLog(
                tenant_id=tenant_id,
                user_id=db_user_id,
                action=action,
                entity_type=entity_type,
                entity_id=entity_id,
                details=details,
                retention_exempt=retention_exempt,
            )
            db.add(audit_log)
            # Flush immediately within the savepoint context to trigger any DB validation errors
            await db.flush()
            return audit_log
    except Exception as e:
        logger.error(f"Soft-failure: Audit log creation failed: {e}", exc_info=True)
        return None


async def list_audit_logs(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    limit: int = 100,
    offset: int = 0,
) -> tuple[list[AuditLog], int]:
    # Count total items
    count_query = select(func.count(AuditLog.id)).where(AuditLog.tenant_id == tenant_id)
    count_res = await db.execute(count_query)
    total = count_res.scalar() or 0

    # Fetch records sorted by created_at DESC (newest first)
    query = (
        select(AuditLog)
        .where(AuditLog.tenant_id == tenant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    res = await db.execute(query)
    items = list(res.scalars().all())

    return items, total


async def get_audit_log(
    db: AsyncSession,
    tenant_id: uuid.UUID,
    audit_log_id: uuid.UUID,
) -> AuditLog:
    query = select(AuditLog).where(
        AuditLog.id == audit_log_id,
        AuditLog.tenant_id == tenant_id,
    )
    res = await db.execute(query)
    log = res.scalar_one_or_none()
    if not log:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audit log not found",
        )
    return log
