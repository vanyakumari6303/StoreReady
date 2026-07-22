# create_tenant.py

import asyncio
from sqlalchemy import text
from app.database.session import AsyncSessionLocal

async def main():
    async with AsyncSessionLocal() as db:

        await db.execute(
            text("""
            INSERT INTO tenants
            (
                id,
                name,
                slug,
                category,
                is_active
            )
            VALUES
            (
                '550e8400-e29b-41d4-a716-446655440000',
                'Demo Tenant',
                'demo-tenant',
                'OTHER',
                true
            )
            """)
        )

        await db.commit()

        print("Tenant created")

asyncio.run(main())