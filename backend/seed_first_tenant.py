"""
Seed script for local development.
Creates a demo tenant and OWNER user if they don't already exist.

Usage:
    python seed_first_tenant.py

Credentials after seeding:
    Tenant ID:  (printed to stdout)
    Tenant Slug: demo-store
    Email:       admin@storeready.dev
    Password:    Admin123!
"""
import asyncio
import sys
from sqlalchemy import select

# Ensure the app module is importable
sys.path.insert(0, ".")

from app.database import base  # noqa: F401
from app.database.session import AsyncSessionLocal
from app.models.tenant import Tenant, TenantCategory
from app.models.user import User
from app.models.enums import UserRole
from app.core.security import get_password_hash


DEMO_TENANT_SLUG = "demo-store"
DEMO_TENANT_NAME = "Demo Store"
DEMO_OWNER_EMAIL = "admin@storeready.dev"
DEMO_OWNER_PASSWORD = "Admin123!"
DEMO_OWNER_NAME = "Admin User"


async def seed():
    async with AsyncSessionLocal() as db:
        # Check if demo tenant already exists (idempotent)
        result = await db.execute(
            select(Tenant).where(Tenant.slug == DEMO_TENANT_SLUG)
        )
        existing_tenant = result.scalar_one_or_none()

        if existing_tenant:
            print(f"\n✓ Demo tenant already exists:")
            print(f"  Tenant ID:   {existing_tenant.id}")
            print(f"  Tenant Slug: {existing_tenant.slug}")
            print(f"  Tenant Name: {existing_tenant.name}")

            # Check if owner user exists
            user_result = await db.execute(
                select(User).where(
                    User.tenant_id == existing_tenant.id,
                    User.email == DEMO_OWNER_EMAIL
                )
            )
            existing_user = user_result.scalar_one_or_none()
            if existing_user:
                print(f"  Owner Email: {existing_user.email}")
                print(f"  Owner ID:    {existing_user.id}")
            else:
                print(f"  ⚠ Owner user not found — creating...")
                owner = User(
                    tenant_id=existing_tenant.id,
                    full_name=DEMO_OWNER_NAME,
                    email=DEMO_OWNER_EMAIL,
                    hashed_password=get_password_hash(DEMO_OWNER_PASSWORD),
                    role=UserRole.OWNER,
                    is_active=True,
                )
                db.add(owner)
                await db.commit()
                await db.refresh(owner)
                print(f"  ✓ Owner created: {owner.email} (ID: {owner.id})")

            print(f"\n  Login credentials:")
            print(f"    Email:    {DEMO_OWNER_EMAIL}")
            print(f"    Password: {DEMO_OWNER_PASSWORD}")
            return

        # Create new demo tenant
        tenant = Tenant(
            name=DEMO_TENANT_NAME,
            slug=DEMO_TENANT_SLUG,
            category=TenantCategory.OTHER,
            is_active=True,
        )
        db.add(tenant)
        await db.flush()

        # Create OWNER user
        owner = User(
            tenant_id=tenant.id,
            full_name=DEMO_OWNER_NAME,
            email=DEMO_OWNER_EMAIL,
            hashed_password=get_password_hash(DEMO_OWNER_PASSWORD),
            role=UserRole.OWNER,
            is_active=True,
        )
        db.add(owner)
        await db.commit()

        await db.refresh(tenant)
        await db.refresh(owner)

        print(f"\n✓ Demo tenant seeded successfully!")
        print(f"  Tenant ID:   {tenant.id}")
        print(f"  Tenant Slug: {tenant.slug}")
        print(f"  Tenant Name: {tenant.name}")
        print(f"  Category:    {tenant.category.value}")
        print(f"  Owner ID:    {owner.id}")
        print(f"  Owner Email: {owner.email}")
        print(f"\n  Login credentials:")
        print(f"    Email:    {DEMO_OWNER_EMAIL}")
        print(f"    Password: {DEMO_OWNER_PASSWORD}")


if __name__ == "__main__":
    asyncio.run(seed())
