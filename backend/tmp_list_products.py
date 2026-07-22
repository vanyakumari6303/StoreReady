import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text


async def main() -> None:
    engine = create_async_engine(
        "postgresql+asyncpg://postgres:postgres@storeready_postgres:5432/storeready"
    )
    async with engine.connect() as conn:
        res = await conn.execute(text("SELECT name FROM products ORDER BY name"))
        rows = res.fetchall()
        print("COUNT", len(rows))
        for (name,) in rows:
            print(name)


if __name__ == "__main__":
    asyncio.run(main())

