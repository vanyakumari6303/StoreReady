import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.auth import UserRegister
from app.core.security import get_password_hash, verify_password, create_access_token

async def register_user(db: AsyncSession, tenant_id: uuid.UUID, data: UserRegister) -> User:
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

async def authenticate_user(db: AsyncSession, tenant_id: uuid.UUID, email: str, password: str) -> User:
    result = await db.execute(select(User).where(User.tenant_id == tenant_id, User.email == email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return user

def create_token(user: User) -> str:
    return create_access_token(user_id=str(user.id), tenant_id=str(user.tenant_id))
