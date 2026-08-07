import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.product import Product
from app.services.image_search_service import search_product_image

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Product))
        products = list(res.scalars().all())
        print(f"Total products: {len(products)}")

        updated_count = 0
        for product in products:
            new_image = await search_product_image(
                name=product.name,
                category=product.category,
                description=product.description,
            )
            if product.image_url != new_image:
                print(f"Updating: {product.name}\n  OLD: {product.image_url}\n  NEW: {new_image}")
                product.image_url = new_image
                updated_count += 1

        if updated_count > 0:
            await db.commit()
            print(f"\nCommitted {updated_count} image URL updates.")
        else:
            print("\nNo changes needed - all images are already correct.")

if __name__ == "__main__":
    asyncio.run(main())
