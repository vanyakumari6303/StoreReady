import asyncio
import uuid
from sqlalchemy import select
from app.database.session import AsyncSessionLocal
from app.models.user import User
from app.models.tenant import Tenant
from app.models.enums import UserRole
from app.models.customer import Customer
from app.services.audit_log_service import create_audit_log
from app.core.security import get_password_hash

async def simulate_google_login(email: str, google_sub: str, tenant_id_str: str):
    tenant_id = uuid.UUID(tenant_id_str)
    
    async with AsyncSessionLocal() as db:
        try:
            # 1. Fetch tenant
            res = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
            tenant = res.scalar_one_or_none()
            if not tenant:
                print("Tenant not found")
                return

            print(f"Loaded tenant: {tenant.name}")

            # 2. Find or create CUSTOMER user for this tenant
            user_res = await db.execute(
                select(User).where(User.tenant_id == tenant.id, User.email == email)
            )
            user = user_res.scalar_one_or_none()

            avatar_url = "http://example.com/avatar.png"
            full_name = "Vanya Kumari"

            if user:
                print(f"Found existing user: {user.email}, role: {user.role}")
                if user.role != UserRole.CUSTOMER:
                    print("Error: Account is a merchant account (403 expected)")
                    return
                # Update Google info
                if not user.google_id:
                    user.google_id = google_sub
                if avatar_url and not user.avatar_url:
                    user.avatar_url = avatar_url
                user.email_verified = True
                db.add(user)
            else:
                print("Creating new customer user...")
                customer = Customer(
                    tenant_id=tenant.id,
                    name=full_name,
                    email=email,
                    is_active=True
                )
                db.add(customer)
                await db.flush()

                user = User(
                    tenant_id=tenant.id,
                    email=email,
                    full_name=full_name,
                    customer_id=customer.id,
                    hashed_password=get_password_hash(uuid.uuid4().hex),
                    role=UserRole.CUSTOMER,
                    google_id=google_sub,
                    avatar_url=avatar_url,
                    auth_provider="GOOGLE",
                    email_verified=True,
                    is_active=True,
                )
                db.add(user)
                await db.flush()

            await create_audit_log(
                db=db,
                tenant_id=tenant.id,
                user_id=user.id,
                action="storefront_google_login",
                entity_type="user",
                entity_id=user.id,
                details={"email": email}
            )
            await db.commit()
            print("Commit succeeded!")
        except Exception as e:
            import traceback
            print("Error caught during simulation:")
            traceback.print_exc()
            await db.rollback()

if __name__ == "__main__":
    # Let's simulate with the existing email vanyak6303@gmail.com
    # And the SAME google sub on a DIFFERENT tenant!
    asyncio.run(simulate_google_login(
        email="vanyak6303@gmail.com",
        google_sub="google-sub-unique-99999",
        tenant_id_str="2e255723-0575-44c6-bf14-48b2effe2a18"
    ))
