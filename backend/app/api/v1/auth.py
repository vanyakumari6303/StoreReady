import uuid
from datetime import datetime, UTC
from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.database.session import get_db
from app.api.v1.deps import get_current_tenant, get_current_user, rate_limit
from app.schemas.auth import UserRegister, UserLogin, Token, TokenWithUser, UserResponse, GoogleLoginRequest, SendOtpRequest, VerifyOtpRequest
from app.services.auth_service import register_user, authenticate_user, create_token, get_or_create_google_user
from app.services.twilio_service import OTPStore, send_otp_sms
import random
from app.core.security import decode_token, get_password_hash
from app.models.tenant import Tenant
from app.models.user import User
from app.core.config import settings
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

router = APIRouter()

class PasswordResetRequest(BaseModel):
    email: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str

@router.post("/register", response_model=UserResponse, summary="Register a new owner", description="Registers a new owner user for the tenant.")
async def register(
    data: UserRegister,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    user = await register_user(db, tenant.id, data)
    return user

@router.post(
    "/login", 
    response_model=Token, 
    summary="User login authentication", 
    description="Authenticates credentials and returns a JWT access token. Limited to 5 requests per minute.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))]
)
async def login(
    data: UserLogin,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    from app.services.audit_log_service import create_audit_log
    try:
        user = await authenticate_user(db, tenant.id, data.email, data.password)
    except HTTPException as e:
        if e.status_code == status.HTTP_401_UNAUTHORIZED:
            await create_audit_log(
                db=db,
                tenant_id=tenant.id,
                user_id=uuid.UUID(int=0),  # System user
                action="login_failure",
                entity_type="user",
                entity_id=None,
                details={"email": data.email}
            )
            await db.commit()
        raise e

    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=user.id,
        action="login_success",
        entity_type="user",
        entity_id=user.id,
        details={"email": data.email}
    )
    await db.commit()
    token_data = create_token(user)
    return Token(**token_data)

@router.post(
    "/refresh",
    response_model=Token,
    summary="Rotate refresh token into a new session pair",
    description="Validates a refresh token and returns a freshly issued access/refresh token pair.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))],
)
async def refresh(
    data: RefreshTokenRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db),
):
    payload = decode_token(data.refresh_token, expected_type="refresh")
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    user_id = payload.get("sub")
    token_tenant_id = payload.get("tenant_id")
    if not user_id or not token_tenant_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    if str(tenant.id) != token_tenant_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token tenant mismatch")

    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()
    if not user or not user.is_active or user.tenant_id != tenant.id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")

    token_data = create_token(user)
    return Token(**token_data)


@router.post(
    "/password-reset", 
    summary="Request password reset link", 
    description="Simulates sending a password reset email and records the request in audit logs. Limited to 5 requests per minute.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))]
)
async def password_reset(
    data: PasswordResetRequest,
    tenant: Tenant = Depends(get_current_tenant),
    db: AsyncSession = Depends(get_db)
):
    from app.services.audit_log_service import create_audit_log
    await create_audit_log(
        db=db,
        tenant_id=tenant.id,
        user_id=uuid.UUID(int=0),
        action="password_reset",
        entity_type="user",
        entity_id=None,
        details={"email": data.email}
    )
    await db.commit()
    return {"message": "Password reset email sent if account exists"}

@router.get("/me", response_model=UserResponse, summary="Retrieve current user profile", description="Fetches profile information for the authenticated user session.")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post(
    "/google/login",
    response_model=TokenWithUser,
    summary="Google One Tap / ID Token login",
    description="Verifies a Google ID token (from One Tap or sign‑in button) and returns the standard JWT pair plus the user object.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))],
)
async def google_login(
    payload: GoogleLoginRequest,
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db),
):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth is not configured on the backend server.",
        )

    # Verify the ID token with Google
    try:
        request = google_requests.Request()
        idinfo = id_token.verify_oauth2_token(
            payload.credential,
            request,
            settings.GOOGLE_CLIENT_ID,
        )
    except Exception as exc:  # includes ValueError, google.auth.exceptions.GoogleAuthError
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Google token",
        ) from exc

    # Basic claim checks
    if idinfo.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid Google token")
    if not idinfo.get("email_verified"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email not verified by Google")

    email = idinfo["email"].lower()
    name = idinfo.get("name")
    picture = idinfo.get("picture")
    google_sub = idinfo["sub"]

    tenant_id = None
    if x_tenant_id:
        try:
            tenant_id = uuid.UUID(x_tenant_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid X-Tenant-ID header format. Must be a valid UUID."
            )
        
        result = await db.execute(select(Tenant).where(Tenant.id == tenant_id))
        tenant_obj = result.scalar_one_or_none()
        if not tenant_obj:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tenant not found."
            )
        if not tenant_obj.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Tenant is inactive."
            )

    # Get or create the user (handles linking if email already exists within tenant context)
    user = await get_or_create_google_user(
        db,
        tenant_id,
        email,
        name,
        picture,
        google_sub,
    )

    # Audit log
    from app.services.audit_log_service import create_audit_log
    await create_audit_log(
        db=db,
        tenant_id=user.tenant_id,
        user_id=user.id,
        action="login_success_google",
        entity_type="user",
        entity_id=user.id,
        details={"email": email},
    )
    await db.commit()

    # Issue standard JWT pair
    token_data = create_token(user)
    return TokenWithUser(**token_data, user=UserResponse.model_validate(user))


@router.post(
    "/send-otp",
    summary="Send verification OTP via Twilio Verify SMS",
    description="Sends an OTP code via Twilio Verify to the normalized phone number."
)
@router.post(
    "/phone/send-otp",
    include_in_schema=False
)
async def send_otp(
    data: SendOtpRequest,
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db)
):
    from app.utils.phone import normalize_phone
    from app.services.otp_rate_limiter import check_send_otp_rate_limit
    from app.services.sms_service import SmsService
    from app.services.audit_log_service import create_audit_log

    try:
        phone_normalized = normalize_phone(data.phone)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )

    # Check 15-minute rate limit (max 5 requests per phone)
    try:
        check_send_otp_rate_limit(phone_normalized)
    except HTTPException as exc:
        # Audit log rate limit event
        tenant_uuid = uuid.UUID(x_tenant_id) if x_tenant_id else None
        await create_audit_log(
            db=db,
            tenant_id=tenant_uuid,
            user_id=None,
            action="OTP_RATE_LIMITED",
            entity_type="phone",
            entity_id=phone_normalized,
            details={"phone": phone_normalized, "reason": "send_limit_exceeded"}
        )
        await db.commit()
        raise exc

    # Dispatch OTP via SmsService (Twilio Verify)
    sms_service = SmsService()
    try:
        sms_service.sendOtp(phone_normalized)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to dispatch SMS verification: {str(exc)}"
        ) from exc

    # Create audit log
    tenant_uuid = uuid.UUID(x_tenant_id) if x_tenant_id else None
    await create_audit_log(
        db=db,
        tenant_id=tenant_uuid,
        user_id=None,
        action="OTP_SENT",
        entity_type="phone",
        entity_id=phone_normalized,
        details={"phone": phone_normalized}
    )
    await db.commit()

    return {"success": True, "message": "Verification code dispatched successfully via SMS."}


@router.post(
    "/verify-otp",
    response_model=TokenWithUser,
    summary="Verify OTP via Twilio Verify and issue JWT authentication pair",
    description="Validates the OTP with Twilio Verify, authenticates or registers user by phone, and returns JWT tokens."
)
@router.post(
    "/phone/verify-otp",
    response_model=TokenWithUser,
    include_in_schema=False
)
async def verify_otp(
    data: VerifyOtpRequest,
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db)
):
    from app.utils.phone import normalize_phone
    from app.services.otp_rate_limiter import check_verify_otp_rate_limit
    from app.services.sms_service import SmsService
    from app.services.audit_log_service import create_audit_log
    from app.models.enums import UserRole
    from app.models.tenant import Tenant

    try:
        phone_normalized = normalize_phone(data.phone)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )

    # Check 15-minute rate limit for verification attempts
    try:
        check_verify_otp_rate_limit(phone_normalized)
    except HTTPException as exc:
        tenant_uuid = uuid.UUID(x_tenant_id) if x_tenant_id else None
        await create_audit_log(
            db=db,
            tenant_id=tenant_uuid,
            user_id=None,
            action="OTP_RATE_LIMITED",
            entity_type="phone",
            entity_id=phone_normalized,
            details={"phone": phone_normalized, "reason": "verify_limit_exceeded"}
        )
        await db.commit()
        raise exc

    # Verify code via Twilio Verify (ISmsProvider)
    sms_service = SmsService()
    try:
        is_valid = sms_service.verifyOtp(phone_normalized, data.otp)
    except Exception as exc:
        tenant_uuid = uuid.UUID(x_tenant_id) if x_tenant_id else None
        await create_audit_log(
            db=db,
            tenant_id=tenant_uuid,
            user_id=None,
            action="OTP_FAILED",
            entity_type="phone",
            entity_id=phone_normalized,
            details={"phone": phone_normalized, "reason": str(exc)}
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code."
        ) from exc

    if not is_valid:
        tenant_uuid = uuid.UUID(x_tenant_id) if x_tenant_id else None
        await create_audit_log(
            db=db,
            tenant_id=tenant_uuid,
            user_id=None,
            action="OTP_FAILED",
            entity_type="phone",
            entity_id=phone_normalized,
            details={"phone": phone_normalized, "reason": "code_mismatch"}
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification code."
        )

    tenant_uuid = None
    if x_tenant_id:
        try:
            tenant_uuid = uuid.UUID(x_tenant_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid X-Tenant-ID header UUID format.")

    from app.services.auth_service import PhoneAuthService
    user = await PhoneAuthService.get_or_create_user_by_phone(
        db=db,
        tenant_id=tenant_uuid,
        phone_normalized=phone_normalized,
        is_customer=bool(x_tenant_id)
    )

    # Audit log OTP_VERIFIED
    await create_audit_log(
        db=db,
        tenant_id=user.tenant_id,
        user_id=user.id,
        action="OTP_VERIFIED",
        entity_type="user",
        entity_id=user.id,
        details={"phone": phone_normalized}
    )
    await db.commit()
    await db.refresh(user)

    # Issue standard StoreReady JWT pair
    token_data = create_token(user)
    return TokenWithUser(**token_data, user=UserResponse.model_validate(user))

