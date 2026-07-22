import asyncio
import traceback
import uuid
from sqlalchemy import select
from app.database import base  # noqa: F401
from app.models.tenant import Tenant
from app.database.session import AsyncSessionLocal
from app.services.dashboard_service import get_dashboard_summary

async def test_dashboard():
    print("Connecting to PostgreSQL...")
    async with AsyncSessionLocal() as db:
        # Fetch the first tenant to use its ID dynamically
        tenant_res = await db.execute(select(Tenant).limit(1))
        tenant = tenant_res.scalar_one_or_none()
        if not tenant:
            print("No tenants found in PostgreSQL database! Please run onboarding first.")
            return
        
        tenant_id = tenant.id
        print(f"Executing get_dashboard_summary for tenant {tenant_id} ({tenant.name})...")
        try:
            result = await get_dashboard_summary(db, tenant_id)
            print("Dashboard load succeeded!")
            print("Dashboard Data:", result)
        except Exception as e:
            print("\n!!! DASHBOARD FAILED WITH EXCEPTION !!!")
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_dashboard())
