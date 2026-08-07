import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.user import User

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).order_by(User.created_at.desc()).limit(5))
        users = res.scalars().all()
        print("Recent users:")
        for u in users:
            print(f"ID: {u.id}, Email: {u.email}, Phone: {u.phone}, Role: {u.role}, Tenant ID: {u.tenant_id}, Active: {u.is_active}")

if __name__ == "__main__":
    asyncio.run(main())
