import asyncio
import uuid
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.tenant import Tenant, TenantCategory
from app.models.user import User
from app.models.enums import UserRole
from app.core.security import decode_token, create_access_token
from app.services.onboarding_service import create_tenant_with_owner
from app.schemas.onboarding import OnboardingRequest

async def test_auth():
    print("=== STARTING AUTH DIAGNOSTIC ===")
    async with AsyncSessionLocal() as db:
        try:
            # Create a test onboarding tenant
            onboard_req = OnboardingRequest(
                business_name=f"Diag Store {uuid.uuid4().hex[:6]}",
                category="other",
                owner_name="Diagnostic Owner",
                owner_email=f"diag_owner_{uuid.uuid4().hex[:6]}@example.com",
                owner_password="Password123"
            )
            print("Creating tenant and user...")
            res = await create_tenant_with_owner(db, onboard_req)
            print("Onboarding Response:", res)
            
            # Commit the session to make it persistent
            await db.commit()
            
            # Now let's try to verify the token and load the profile
            token = res.access_token
            tenant_id = str(res.tenant_id)
            
            print("\nDecoding token...")
            payload = decode_token(token, expected_type="access")
            print("Decoded Payload:", payload)
            
            sub = payload.get("sub")
            token_tenant_id = payload.get("tenant_id")
            scope = payload.get("scope")
            
            print(f"Token claims: sub={sub}, tenant_id={token_tenant_id}, scope={scope}")
            
            # Get Tenant
            print("\nFetching tenant from DB...")
            tenant_res = await db.execute(select(Tenant).where(Tenant.id == uuid.UUID(tenant_id)))
            tenant = tenant_res.scalar_one_or_none()
            if not tenant:
                print("ERROR: Tenant not found in DB!")
                return
            print(f"Tenant found: {tenant.name}, Active: {tenant.is_active}")
            
            # Get User
            print("\nFetching user from DB...")
            user_res = await db.execute(select(User).where(User.id == uuid.UUID(sub)))
            user = user_res.scalar_one_or_none()
            if not user:
                print("ERROR: User not found in DB!")
                return
            print(f"User found: {user.email}, Tenant: {user.tenant_id}, Active: {user.is_active}, Role: {user.role}")
            
            # Run Guards
            if str(tenant.id) != token_tenant_id:
                print(f"ERROR: Token tenant scope mismatch! {tenant.id} != {token_tenant_id}")
                return
                
            if user.tenant_id != tenant.id:
                print(f"ERROR: User tenant mismatch! {user.tenant_id} != {tenant.id}")
                return
                
            print("\n>>> ALL BACKEND AUTH GUARDS PASSED SUCCESSFULLY! <<<")
            
        except Exception as e:
            print("EXCEPTION OCCURRED:", e)
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_auth())
