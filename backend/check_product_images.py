import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.product import Product

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Product).where(Product.name.like('%Power Bank%')))
        products = res.scalars().all()
        print("Power Bank products in DB:")
        for p in products:
            print(f"ID: {p.id}, Name: {p.name}, Category: {p.category}, Image URL: {p.image_url}")

if __name__ == "__main__":
    asyncio.run(main())
