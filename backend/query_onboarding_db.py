import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def main():
    engine = create_async_engine(
        "postgresql+asyncpg://postgres:postgres@localhost:5432/storeready"
    )
    async with engine.connect() as conn:
        with open("db_verification.txt", "w", encoding="utf-8") as f:
            f.write("=== DB VERIFICATION ===\n")
            
            f.write("\n--- Querying Tenants ---\n")
            res_tenant = await conn.execute(
                text("SELECT id, name, slug, category, is_active, created_at FROM tenants WHERE slug = 'swagger-ui-test-store'")
            )
            for row in res_tenant:
                f.write(str(row) + "\n")
                
            f.write("\n--- Querying Users ---\n")
            res_user = await conn.execute(
                text("SELECT id, email, role, is_active, tenant_id, created_at FROM users WHERE email = 'swagger_owner@test.com'")
            )
            for row in res_user:
                f.write(str(row) + "\n")
                
    print("Done querying")

if __name__ == "__main__":
    asyncio.run(main())
