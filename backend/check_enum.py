import asyncio
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy import text

DATABASE_URL = 'postgresql+asyncpg://postgres:postgres@localhost:5432/storeready'

async def check_enums():
    engine = create_async_engine(DATABASE_URL)
    async with AsyncSession(engine) as db:
        # Check user_role enum
        res = await db.execute(text(
            "SELECT enumlabel FROM pg_enum "
            "JOIN pg_type ON pg_enum.enumtypid = pg_type.oid "
            "WHERE pg_type.typname = 'user_role' "
            "ORDER BY enumsortorder"
        ))
        rows = res.fetchall()
        print("=== user_role enum values in PostgreSQL ===")
        for row in rows:
            print(f"  '{row[0]}'")

        # Check if CUSTOMER exists
        res2 = await db.execute(text(
            "SELECT role, COUNT(*) FROM users GROUP BY role"
        ))
        print("\n=== Users by role in DB ===")
        for row in res2.fetchall():
            print(f"  role='{row[0]}' count={row[1]}")

    await engine.dispose()

asyncio.run(check_enums())
