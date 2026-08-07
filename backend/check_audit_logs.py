import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.audit_log import AuditLog

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(15))
        logs = res.scalars().all()
        print("Recent audit logs:")
        for log in logs:
            print(f"Time: {log.created_at}, Tenant: {log.tenant_id}, Action: {log.action}, Entity Type: {log.entity_type}, Details: {log.details}")

if __name__ == "__main__":
    asyncio.run(main())
