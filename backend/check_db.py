import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def main():
    engine = create_async_engine(
        "postgresql+asyncpg://postgres:postgres@localhost:5432/storeready"
    )
    async with engine.connect() as conn:
        print("\n=== TENANTS ===")
        result = await conn.execute(
            text("SELECT id, name, slug FROM tenants")
        )
        for row in result:
            print(row)

        print("\n=== USERS ===")
        result = await conn.execute(
            text("SELECT id, email, role, tenant_id FROM users")
        )
        for row in result:
            print(row)

if __name__ == "__main__":
    asyncio.run(main())