import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.user import User

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User))
        users = res.scalars().all()
        print("All users in DB:")
        for u in users:
            print(f"ID: {u.id}, Email: {u.email}, Role: {u.role}, Tenant ID: {u.tenant_id}, Google ID: {u.google_id}, Auth Provider: {u.auth_provider}")

if __name__ == "__main__":
    asyncio.run(main())
