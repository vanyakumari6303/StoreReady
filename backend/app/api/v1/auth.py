from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.session import get_db
from app.api.v1.deps import get_current_tenant, get_current_user
from app.schemas.auth import UserRegister, UserLogin, Token, UserResponse
from app.services.auth_service import register_user, authenticate_user, create_token
from app.models.tenant import Tenant
from app.models.user import User

router = APIRouter()

@router.post("/register", response_model=UserResponse)
async def register(
    data: UserRegister,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    user = await register_user(db, tenant.id, data)
    return user

@router.post("/login", response_model=Token)
async def login(
    data: UserLogin,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    user = await authenticate_user(db, tenant.id, data.email, data.password)
    token_str = create_token(user)
    return Token(access_token=token_str)

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user
