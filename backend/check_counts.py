import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def query():
    engine = create_async_engine("postgresql+asyncpg://postgres:postgres@localhost:5432/storeready")
    async with engine.connect() as conn:
        # Users by role
        result = await conn.execute(text("SELECT role, COUNT(*) as count FROM users GROUP BY role ORDER BY role"))
        rows = result.fetchall()
        print("=== Users by Role ===")
        total = 0
        for row in rows:
            print(f"  {str(row[0]):<12} : {row[1]}")
            total += row[1]
        print(f"  {'TOTAL':<12} : {total}")

        # Tenants (stores)
        result2 = await conn.execute(text("SELECT COUNT(*) FROM tenants"))
        tenants = result2.scalar()
        print(f"\n=== Stores / Tenants ===")
        print(f"  Total Stores : {tenants}")

        # Customers table
        try:
            result3 = await conn.execute(text("SELECT COUNT(*) FROM customers"))
            customers = result3.scalar()
            print(f"\n=== Customer Records (customers table) ===")
            print(f"  Total Customer Profiles : {customers}")
        except Exception as e:
            print(f"  (customers table error: {e})")

    await engine.dispose()

asyncio.run(query())
