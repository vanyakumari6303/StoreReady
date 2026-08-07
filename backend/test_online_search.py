import asyncio
from app.services.image_search_service import search_online_image

async def main():
    queries = [
        "Power Bank 10000mAh",
        "Power Bank 20000mAh",
        "Wireless Mouse",
        "Basmati Rice"
    ]
    for q in queries:
        img = await search_online_image(q)
        print(f"Query: {q} => Image: {img}")

if __name__ == "__main__":
    asyncio.run(main())
