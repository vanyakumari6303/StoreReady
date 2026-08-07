import asyncio
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.user_identity_provider import UserIdentityProvider

async def main():
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(UserIdentityProvider))
        providers = res.scalars().all()
        print("All UserIdentityProviders:")
        for p in providers:
            print(f"ID: {p.id}, User ID: {p.user_id}, Provider: {p.provider}, Provider User ID: {p.provider_user_id}, Email: {p.provider_email}")

if __name__ == "__main__":
    asyncio.run(main())
