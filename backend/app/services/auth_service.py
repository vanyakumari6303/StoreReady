import uuid
from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.user import User
from app.models.enums import UserRole, IdentityProvider
from app.models.user_identity_provider import UserIdentityProvider
from app.models.tenant import Tenant, TenantCategory
from app.services.onboarding_service import _slugify, _ensure_unique_slug
from app.schemas.auth import UserRegister
from app.core.security import get_password_hash, verify_password, create_access_token, create_refresh_token

class JWTService:
    @staticmethod
    def create_token(user: User) -> dict[str, str]:
        scope = "customer" if user.role == UserRole.CUSTOMER else "admin"
        return {
            "access_token": create_access_token(user_id=str(user.id), tenant_id=str(user.tenant_id), scope=scope),
            "refresh_token": create_refresh_token(user_id=str(user.id), tenant_id=str(user.tenant_id), scope=scope),
        }

class PasswordAuthService:
    @staticmethod
    async def register(db: AsyncSession, tenant_id: uuid.UUID, data: UserRegister) -> User:
        result = await db.execute(select(User).where(User.tenant_id == tenant_id, User.email == data.email))
        if result.scalar_one_or_none():
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

        user = User(
            tenant_id=tenant_id,
            email=data.email,
            full_name=data.full_name,
            hashed_password=get_password_hash(data.password),
            role=UserRole.OWNER,
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return user

    @staticmethod
    async def authenticate(db: AsyncSession, tenant_id: uuid.UUID, email: str, password: str) -> User:
        result = await db.execute(select(User).where(User.tenant_id == tenant_id, User.email == email))
        user = result.scalar_one_or_none()
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
        return user

class GoogleAuthService:
    @staticmethod
    async def get_or_create_user(
        db: AsyncSession,
        tenant_id: uuid.UUID | None,
        email: str,
        full_name: str | None,
        avatar_url: str | None,
        google_sub: str,
    ) -> User:
        # Search for existing identity provider link globally
        query = select(UserIdentityProvider).where(
            UserIdentityProvider.provider == IdentityProvider.GOOGLE,
            UserIdentityProvider.provider_user_id == google_sub
        )
        result = await db.execute(query)
        providers = result.scalars().all()

        linked_user = None
        for p in providers:
            user_res = await db.execute(select(User).where(User.id == p.user_id))
            u = user_res.scalar_one_or_none()
            if u:
                if tenant_id is None or u.tenant_id == tenant_id:
                    linked_user = u
                    p.last_login = datetime.now(timezone.utc).replace(tzinfo=None)
                    p.provider_email = email
                    p.provider_name = full_name
                    p.provider_picture = avatar_url
                    db.add(p)
                    break

        if linked_user:
            linked_user.last_login = datetime.now(timezone.utc).replace(tzinfo=None)
            if avatar_url and not linked_user.avatar_url:
                linked_user.avatar_url = avatar_url
            db.add(linked_user)
            await db.commit()
            await db.refresh(linked_user)
            return linked_user

        # No existing link found: handle linking or creation
        user_res = await db.execute(select(User).where(User.email == email))
        user = user_res.scalars().first()

        if user:
            link = UserIdentityProvider(
                user_id=user.id,
                provider=IdentityProvider.GOOGLE,
                provider_user_id=google_sub,
                provider_email=email,
                provider_name=full_name,
                provider_picture=avatar_url,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(link)
            user.email_verified = True
            if avatar_url and not user.avatar_url:
                user.avatar_url = avatar_url
            user.last_login = datetime.now(timezone.utc).replace(tzinfo=None)
            db.add(user)
            await db.commit()
            await db.refresh(user)
            return user

        if tenant_id is not None:
            user = User(
                tenant_id=tenant_id,
                email=email,
                full_name=full_name or email.split("@")[0],
                hashed_password=get_password_hash(uuid.uuid4().hex),
                role=UserRole.OWNER,
                google_id=google_sub,
                avatar_url=avatar_url,
                auth_provider="GOOGLE",
                email_verified=True,
                is_active=True,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(user)
            await db.flush()

            link = UserIdentityProvider(
                user_id=user.id,
                provider=IdentityProvider.GOOGLE,
                provider_user_id=google_sub,
                provider_email=email,
                provider_name=full_name,
                provider_picture=avatar_url,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(link)
            await db.commit()
            await db.refresh(user)
            return user
        else:
            business_name = f"{full_name or email.split('@')[0]}'s Store"
            base_slug = _slugify(business_name)
            slug = await _ensure_unique_slug(db, base_slug)

            tenant = Tenant(
                name=business_name,
                slug=slug,
                category=TenantCategory.OTHER,
                is_active=True,
            )
            db.add(tenant)
            await db.flush()

            user = User(
                tenant_id=tenant.id,
                email=email,
                full_name=full_name or email.split("@")[0],
                hashed_password=get_password_hash(uuid.uuid4().hex),
                role=UserRole.OWNER,
                google_id=google_sub,
                avatar_url=avatar_url,
                auth_provider="GOOGLE",
                email_verified=True,
                is_active=True,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(user)
            await db.flush()

            link = UserIdentityProvider(
                user_id=user.id,
                provider=IdentityProvider.GOOGLE,
                provider_user_id=google_sub,
                provider_email=email,
                provider_name=full_name,
                provider_picture=avatar_url,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None),
            )
            db.add(link)
            await db.commit()
            await db.refresh(user)
            return user

class PhoneAuthService:
    @staticmethod
    async def get_or_create_user_by_phone(
        db: AsyncSession,
        tenant_id: uuid.UUID | None,
        phone_normalized: str,
        is_customer: bool = False
    ) -> User:
        if tenant_id:
            result = await db.execute(select(User).where(User.tenant_id == tenant_id, User.phone == phone_normalized))
            user = result.scalar_one_or_none()
        else:
            result = await db.execute(select(User).where(User.phone == phone_normalized))
            user = result.scalars().first()

        if not user:
            final_tenant_id = tenant_id
            if not final_tenant_id:
                clean_name = phone_normalized.replace("+", "").strip()
                tenant = Tenant(
                    name=f"Store-{clean_name}",
                    slug=f"store-{clean_name}",
                    is_active=True
                )
                db.add(tenant)
                await db.flush()
                final_tenant_id = tenant.id

            placeholder_email = f"phone_{phone_normalized.replace('+', '')}@phone.storeready.internal" if not is_customer else f"customer_{phone_normalized.replace('+', '')}@store.storeready.internal"
            user = User(
                tenant_id=final_tenant_id,
                email=placeholder_email,
                phone=phone_normalized,
                full_name=f"Shopper ({phone_normalized[-4:]})" if is_customer else f"Phone User ({phone_normalized[-4:]})",
                hashed_password=get_password_hash(uuid.uuid4().hex),
                role=UserRole.CUSTOMER if is_customer else UserRole.OWNER,
                auth_provider="PHONE",
                email_verified=True,
                is_active=True,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None)
            )
            db.add(user)
            await db.flush()

            if is_customer:
                from app.models.customer import Customer
                # Check or create Customer record for dashboard visibility
                cust_res = await db.execute(
                    select(Customer).where(Customer.tenant_id == final_tenant_id, Customer.phone == phone_normalized)
                )
                cust = cust_res.scalar_one_or_none()
                if not cust:
                    cust = Customer(
                        tenant_id=final_tenant_id,
                        name=user.full_name,
                        email=placeholder_email,
                        phone=phone_normalized,
                    )
                    db.add(cust)
                    await db.flush()
                user.customer_id = cust.id
                db.add(user)
        else:
            user.last_login = datetime.now(timezone.utc).replace(tzinfo=None)
            db.add(user)

        # Check for provider linking link
        link_query = select(UserIdentityProvider).where(
            UserIdentityProvider.user_id == user.id,
            UserIdentityProvider.provider == IdentityProvider.PHONE
        )
        link_res = await db.execute(link_query)
        link = link_res.scalar_one_or_none()
        if not link:
            link = UserIdentityProvider(
                user_id=user.id,
                provider=IdentityProvider.PHONE,
                provider_user_id=phone_normalized,
                provider_email=user.email,
                provider_name=user.full_name,
                last_login=datetime.now(timezone.utc).replace(tzinfo=None)
            )
            db.add(link)
            await db.flush()
        else:
            link.last_login = datetime.now(timezone.utc).replace(tzinfo=None)
            db.add(link)

        return user

class AuthenticationService:
    @staticmethod
    def get_jwt_service() -> type[JWTService]:
        return JWTService

    @staticmethod
    def get_password_auth_service() -> type[PasswordAuthService]:
        return PasswordAuthService

    @staticmethod
    def get_google_auth_service() -> type[GoogleAuthService]:
        return GoogleAuthService

    @staticmethod
    def get_phone_auth_service() -> type[PhoneAuthService]:
        return PhoneAuthService

# Backward Compatibility Functions
async def register_user(db: AsyncSession, tenant_id: uuid.UUID, data: UserRegister) -> User:
    return await PasswordAuthService.register(db, tenant_id, data)

async def authenticate_user(db: AsyncSession, tenant_id: uuid.UUID, email: str, password: str) -> User:
    return await PasswordAuthService.authenticate(db, tenant_id, email, password)

def create_token(user: User) -> dict[str, str]:
    return JWTService.create_token(user)

async def get_or_create_google_user(
    db: AsyncSession,
    tenant_id: uuid.UUID | None,
    email: str,
    full_name: str | None,
    avatar_url: str | None,
    google_sub: str,
) -> User:
    return await GoogleAuthService.get_or_create_user(db, tenant_id, email, full_name, avatar_url, google_sub)
