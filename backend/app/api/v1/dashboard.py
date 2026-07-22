from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_admin_user, get_current_tenant
from app.schemas.dashboard import DashboardSummary, DashboardOut
from app.services.dashboard_service import get_dashboard_summary, get_dashboard_summary_old
from app.models.user import User
from app.models.tenant import Tenant

router = APIRouter()


# Preserved for backwards compatibility with existing dashboard tests
@router.get("/summary", response_model=DashboardSummary)
async def dashboard_summary(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_dashboard_summary_old(db, tenant.id)


# New homepage executive dashboard
@router.get("/", response_model=DashboardOut)
async def read_dashboard(
    current_user: User = Depends(get_admin_user),
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    return await get_dashboard_summary(db, tenant.id)

