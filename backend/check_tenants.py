import asyncio
from sqlalchemy import text
from app.database.session import AsyncSessionLocal

async def main():
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            text("SELECT id, name, slug FROM tenants")
        )

        rows = result.fetchall()

        print("\nTENANTS:")
        for row in rows:
            print(row)

asyncio.run(main())