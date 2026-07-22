import asyncio
import traceback
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.schemas.onboarding import OnboardingRequest
from app.services.onboarding_service import create_tenant_with_owner

async def test_onboarding():
    print("Connecting to PostgreSQL...")
    async with AsyncSessionLocal() as db:
        payload = OnboardingRequest(
            business_name="PG Onboarding Test Store",
            category="food",
            owner_name="Test Owner",
            owner_email="pg_test_owner@example.com",
            owner_password="SecurePassword123!"
        )
        try:
            print("Executing create_tenant_with_owner...")
            result = await create_tenant_with_owner(db, payload)
            print("Onboarding succeeded! Committing...")
            await db.commit()
            print("Onboarding Response:", result)
        except Exception as e:
            print("\n!!! ONBOARDING FAILED WITH EXCEPTION !!!")
            traceback.print_exc()
            await db.rollback()

if __name__ == "__main__":
    asyncio.run(test_onboarding())
