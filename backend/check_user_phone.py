import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.user import User
from app.models.customer import Customer

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(User).where(User.email == 'vanyak6303@gmail.com'))
        users = res.scalars().all()
        for u in users:
            print(f"User email: {u.email}")
            print(f"User phone: {u.phone}")
            print(f"User customer_id: {u.customer_id}")
            if u.customer_id:
                c_res = await db.execute(select(Customer).where(Customer.id == u.customer_id))
                c = c_res.scalar_one_or_none()
                if c:
                    print(f"Customer phone: {c.phone}")

if __name__ == "__main__":
    asyncio.run(main())
