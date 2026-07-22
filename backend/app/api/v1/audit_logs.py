from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.audit_log import AuditLogOut, AuditLogListOut
from app.services.audit_log_service import list_audit_logs, get_audit_log
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


@router.get("/", response_model=AuditLogListOut)
async def read_audit_logs(
    limit: int = Query(100, ge=1, le=100),
    offset: int = Query(0, ge=0),
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    items, total = await list_audit_logs(db, tenant.id, limit=limit, offset=offset)
    # Convert AuditLog models to AuditLogOut schemas
    items_out = [AuditLogOut.model_validate(item) for item in items]
    return AuditLogListOut(items=items_out, total=total)


@router.get("/{audit_log_id}", response_model=AuditLogOut)
async def read_single_audit_log(
    audit_log_id: UUID,
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_audit_log(db, tenant.id, audit_log_id)
