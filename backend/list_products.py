import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def main():
    engine = create_async_engine(
        "postgresql+asyncpg://postgres:postgres@localhost:5432/storeready"
    )
    async with engine.connect() as conn:
        result = await conn.execute(
            text("SELECT name, category FROM products")
        )
        rows = result.fetchall()
        for row in rows:
            print(f"name: {row.name}, category: {row.category}")

if __name__ == "__main__":
    asyncio.run(main())