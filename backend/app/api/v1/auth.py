import uuid
from datetime import datetime, UTC
from fastapi import APIRouter, Depends, HTTPException, status, Header, Request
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
import logging

logger = logging.getLogger(__name__)

router = APIRouter()

class PasswordResetRequest(BaseModel):
    email: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class AccountDeleteRequest(BaseModel):
    """Request for permanently deleting an account.

    confirm: must be the literal string "DELETE" to avoid accidents.
    delete_tenant: if true and the user is an OWNER, the entire tenant (business)
    will be deleted along with all associated data.
    """
    confirm: str
    delete_tenant: bool = False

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


class UserProfileUpdate(BaseModel):
    full_name: str | None = None
    email: str | None = None


@router.put("/me", response_model=UserResponse, summary="Update current user profile")
async def update_me(
    data: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.full_name is not None:
        current_user.full_name = data.full_name
    if data.email is not None:
        current_user.email = data.email
    db.add(current_user)
    await db.commit()
    await db.refresh(current_user)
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

    # Verify the token with Google (ID token or OAuth2 access token)
    idinfo = None
    try:
        request = google_requests.Request()
        idinfo = id_token.verify_oauth2_token(
            payload.credential,
            request,
            settings.GOOGLE_CLIENT_ID,
        )
    except Exception:
        # Fallback to Google OAuth2 userinfo endpoint for access tokens
        try:
            import httpx
            resp = httpx.get(
                "https://www.googleapis.com/oauth2/v3/userinfo",
                headers={"Authorization": f"Bearer {payload.credential}"},
                timeout=5.0
            )
            if resp.status_code == 200:
                data = resp.json()
                idinfo = {
                    "iss": "https://accounts.google.com",
                    "email_verified": data.get("email_verified", True),
                    "email": data.get("email"),
                    "name": data.get("name"),
                    "picture": data.get("picture"),
                    "sub": data.get("sub"),
                }
        except Exception as err:
            logger.warning(f"Google userinfo verification failed: {err}")

    if not idinfo or not idinfo.get("email"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Google token or unable to retrieve user profile.",
        )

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


@router.get(
    "/google",
    summary="Initiate Google OAuth 2.0 authorization code flow",
    description="Redirects the user to Google's OAuth consent screen. After consent, Google redirects back to /auth/google/callback.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))],
)
async def google_oauth_initiate(
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    redirect_url: str | None = None,
):
    """Initiate Google OAuth authorization code flow."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth is not configured on the backend server.",
        )
    
    if not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth client secret is not configured.",
        )
    
    # Validate tenant ID
    tenant_id = None
    if x_tenant_id:
        try:
            tenant_id = uuid.UUID(x_tenant_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid X-Tenant-ID header format. Must be a valid UUID.",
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
    
    # Build redirect URI - use the callback endpoint
    from urllib.parse import urlencode
    base_redirect_uri = settings.GOOGLE_REDIRECT_URI or f"{settings.API_BASE_URL}/api/v1/auth/google/callback"
    if redirect_url:
        base_redirect_uri += f"?redirect_url={redirect_url}"
    
    # Store tenant_id in state parameter for retrieval after callback
    import secrets
    state = secrets.token_urlsafe(32)
    if tenant_id:
        state = f"{tenant_id}:{state}"
    
    # Build Google OAuth URL
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "redirect_uri": base_redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "consent",
        "state": state,
    }
    
    google_auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{urlencode(params)}"
    
    return {"auth_url": google_auth_url, "state": state}


@router.get(
    "/google/callback",
    response_model=TokenWithUser,
    summary="Google OAuth 2.0 callback handler",
    description="Handles the callback from Google after user consent. Exchanges authorization code for tokens and creates/logs in user.",
    dependencies=[Depends(rate_limit(settings.RATE_LIMIT_LOGIN_MAX, settings.RATE_LIMIT_LOGIN_WINDOW))],
)
async def google_oauth_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    x_tenant_id: str | None = Header(None, alias="X-Tenant-ID"),
    db: AsyncSession = Depends(get_db),
):
    """Handle Google OAuth callback and exchange code for tokens."""
    if error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Google OAuth error: {error}",
        )
    
    if not code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Authorization code not provided by Google.",
        )
    
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth is not configured on the backend server.",
        )
    
    # Extract tenant_id from state if present
    tenant_id = None
    if state and ":" in state:
        try:
            tenant_id_str, _ = state.split(":", 1)
            tenant_id = uuid.UUID(tenant_id_str)
        except (ValueError, IndexError):
            pass
    
    # If tenant_id from header, use that
    if x_tenant_id:
        try:
            tenant_id = uuid.UUID(x_tenant_id)
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid X-Tenant-ID header format. Must be a valid UUID."
            )
    
    # Validate tenant if provided
    if tenant_id:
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
    
    # Exchange authorization code for tokens
    import httpx
    token_url = "https://oauth2.googleapis.com/token"
    redirect_uri = settings.GOOGLE_REDIRECT_URI or f"{settings.API_BASE_URL}/api/v1/auth/google/callback"
    
    async with httpx.AsyncClient(timeout=10.0) as client:
        token_resp = await client.post(
            token_url,
            data={
                "code": code,
                "client_id": settings.GOOGLE_CLIENT_ID,
                "client_secret": settings.GOOGLE_CLIENT_SECRET,
                "redirect_uri": redirect_uri,
                "grant_type": "authorization_code",
            },
        )
        
        if token_resp.status_code != 200:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to exchange code for tokens: {token_resp.text}",
            )
        
        token_data = token_resp.json()
        id_token = token_data.get("id_token")
        access_token = token_data.get("access_token")
    
    if not id_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No ID token received from Google.",
        )
    
    # Verify the ID token
    try:
        request_obj = google_requests.Request()
        idinfo = id_token.verify_oauth2_token(
            id_token,
            request_obj,
            settings.GOOGLE_CLIENT_ID,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Google ID token",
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
    
    # Get or create user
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
    request: Request,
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

    # Check if this is an anonymous login request vs authenticated profile linking
    is_authenticated = False
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        is_authenticated = True

    tenant_uuid = None
    if x_tenant_id:
        try:
            tenant_uuid = uuid.UUID(x_tenant_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid X-Tenant-ID header UUID format.")

    if not is_authenticated:
        # For anonymous login attempts, the phone number must already exist in the system
        if tenant_uuid:
            result = await db.execute(select(User).where(User.phone == phone_normalized, User.tenant_id == tenant_uuid))
            user = result.scalar_one_or_none()
        else:
            result = await db.execute(select(User).where(User.phone == phone_normalized))
            user = result.scalars().first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Please create an account, the account does not exist."
            )
    else:
        # For authenticated users (linking phone), check if the number is already linked to someone else
        token = auth_header.split(" ")[1]
        try:
            payload = decode_token(token, expected_type="access")
            if payload:
                user_id = payload.get("sub")
                if user_id:
                    result = await db.execute(
                        select(User).where(User.phone == phone_normalized, User.id != uuid.UUID(user_id))
                    )
                    existing_phone_user = result.scalar_one_or_none()
                    if existing_phone_user:
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail="This phone number is already linked to another account."
                        )
        except HTTPException as he:
            raise he
        except Exception:
            pass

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
    request: Request,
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

    # Check if this is an anonymous login request vs authenticated profile linking
    is_authenticated = False
    auth_header = request.headers.get("Authorization")
    current_user = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            payload = decode_token(token, expected_type="access")
            if payload:
                user_id = payload.get("sub")
                if user_id:
                    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
                    current_user = result.scalar_one_or_none()
                    if current_user:
                        is_authenticated = True
        except Exception:
            pass

    if is_authenticated and current_user:
        # Authenticated user linking their phone number
        # 1. Verify this phone is not already linked to another account
        result = await db.execute(select(User).where(User.phone == phone_normalized, User.id != current_user.id))
        existing_phone_user = result.scalar_one_or_none()
        if existing_phone_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This phone number is already linked to another account."
            )
        
        # 2. Update current user phone
        current_user.phone = phone_normalized
        db.add(current_user)
        user = current_user
        
        # Audit log OTP_VERIFIED
        await create_audit_log(
            db=db,
            tenant_id=user.tenant_id,
            user_id=user.id,
            action="OTP_VERIFIED",
            entity_type="user",
            entity_id=user.id,
            details={"phone": phone_normalized, "action": "link_phone"}
        )
    else:
        # Anonymous login attempt: ensure user exists with that phone number
        if tenant_uuid:
            result = await db.execute(select(User).where(User.phone == phone_normalized, User.tenant_id == tenant_uuid))
            user = result.scalar_one_or_none()
        else:
            result = await db.execute(select(User).where(User.phone == phone_normalized))
            user = result.scalars().first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Please create an account, the account does not exist."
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


@router.delete(
    "/delete-account",
    summary="Permanently delete the authenticated admin account",
    description="Deletes the authenticated user. If `delete_tenant` is true and the user is an OWNER, deletes the entire tenant and all associated data.",
)
async def delete_account(
    data: AccountDeleteRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.confirm != "DELETE":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Confirmation token mismatch. Set `confirm` to 'DELETE' to confirm permanent deletion.")

    # If tenant deletion requested, ensure user has OWNER role
    from app.models.enums import UserRole

    if data.delete_tenant:
        if current_user.role != UserRole.OWNER:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only OWNER users may delete the tenant and all data.")

        # Load tenant and delete it (cascades to users and related data)
        result = await db.execute(select(Tenant).where(Tenant.id == current_user.tenant_id))
        tenant_obj = result.scalar_one_or_none()
        if not tenant_obj:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tenant not found")

        await db.delete(tenant_obj)
        await db.commit()
        return {"message": "Tenant and all associated data permanently deleted."}

    # Otherwise delete only the user account
    await db.delete(current_user)
    await db.commit()
    return {"message": "User account permanently deleted."}

