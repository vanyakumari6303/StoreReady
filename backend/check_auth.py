import asyncio
import uuid
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.tenant import Tenant
from app.models.user import User
from app.core.security import decode_token

async def check():
    print("=== DATABASE INTEGRITY CHECK ===")
    async with AsyncSessionLocal() as db:
        # Check Tenants
        tenants_res = await db.execute(select(Tenant))
        tenants = tenants_res.scalars().all()
        print(f"Total Tenants in DB: {len(tenants)}")
        for t in tenants:
            print(f"- Tenant: {t.name} (ID: {t.id}, Active: {t.is_active})")
            
        # Check Users
        users_res = await db.execute(select(User))
        users = users_res.scalars().all()
        print(f"Total Users in DB: {len(users)}")
        for u in users:
            print(f"- User: {u.email} (ID: {u.id}, Tenant: {u.tenant_id}, Role: {u.role}, Active: {u.is_active})")

if __name__ == "__main__":
    asyncio.run(check())
