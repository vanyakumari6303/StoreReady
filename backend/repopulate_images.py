import asyncio
from app.database.session import AsyncSessionLocal
from app.services.image_search_service import populate_missing_product_images
import logging

logging.basicConfig(level=logging.INFO)

async def main():
    async with AsyncSessionLocal() as db:
        updated = await populate_missing_product_images(db)
        print(f"Updated {updated} product image URLs in the database.")

if __name__ == "__main__":
    asyncio.run(main())
