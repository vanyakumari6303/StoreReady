"""
Fix: Add 'CUSTOMER' (uppercase) to user_role enum in PostgreSQL.
The SQLAlchemy Enum(UserRole) uses member names (uppercase) not values (lowercase).
The DB already has OWNER, MANAGER, STAFF, customer — we need to add CUSTOMER.
"""
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

DATABASE_URL = 'postgresql+asyncpg://postgres:postgres@localhost:5432/storeready'

async def fix_enum():
    engine = create_async_engine(DATABASE_URL)
    async with engine.begin() as conn:
        # Check current enum values
        res = await conn.execute(text(
            "SELECT enumlabel FROM pg_enum "
            "JOIN pg_type ON pg_enum.enumtypid = pg_type.oid "
            "WHERE pg_type.typname = 'user_role' "
            "ORDER BY enumsortorder"
        ))
        current = [r[0] for r in res.fetchall()]
        print("Current user_role enum values:", current)
        
        # Add CUSTOMER if missing
        if 'CUSTOMER' not in current:
            await conn.execute(text("ALTER TYPE user_role ADD VALUE 'CUSTOMER'"))
            print("Added 'CUSTOMER' to user_role enum")
        else:
            print("'CUSTOMER' already exists in enum")
        
        # Also add any other missing uppercase values
        for val in ['OWNER', 'MANAGER', 'STAFF']:
            if val not in current:
                await conn.execute(text(f"ALTER TYPE user_role ADD VALUE '{val}'"))
                print(f"Added '{val}' to user_role enum")
        
        # Verify final state
        res2 = await conn.execute(text(
            "SELECT enumlabel FROM pg_enum "
            "JOIN pg_type ON pg_enum.enumtypid = pg_type.oid "
            "WHERE pg_type.typname = 'user_role' "
            "ORDER BY enumsortorder"
        ))
        final = [r[0] for r in res2.fetchall()]
        print("Final user_role enum values:", final)
    
    await engine.dispose()
    print("Migration complete!")

asyncio.run(fix_enum())
