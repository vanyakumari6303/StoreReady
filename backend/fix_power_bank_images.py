import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.product import Product

POWER_BANK_CORRECT = "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80"
WATCH_URL = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80"
LAPTOP_URL = "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&auto=format&fit=crop&q=80"

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(
            select(Product).where(Product.name.ilike('%power bank%'))
        )
        products = list(res.scalars().all())
        print(f"Power bank products: {len(products)}")

        updated = 0
        for p in products:
            print(f"  {p.name}: {p.image_url}")
            if p.image_url in (WATCH_URL, LAPTOP_URL, None):
                p.image_url = POWER_BANK_CORRECT
                updated += 1
                print(f"    => Fixed to power bank image")

        if updated:
            await db.commit()
            print(f"\nFixed {updated} power bank products.")
        else:
            print(f"\nAll power bank images are already correct!")

if __name__ == "__main__":
    asyncio.run(main())
