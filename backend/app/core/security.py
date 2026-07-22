from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import uuid
import jwt
import bcrypt

# Monkeypatch bcrypt to prevent passlib crash on newer bcrypt versions
_orig_hashpw = bcrypt.hashpw
def _patched_hashpw(password, salt):
    if len(password) > 72:
        password = password[:72]
    return _orig_hashpw(password, salt)
bcrypt.hashpw = _patched_hashpw

from passlib.context import CryptContext
from app.core.config import settings

# Password hashing configuration
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def _create_token(
    user_id: str,
    tenant_id: str,
    token_type: str,
    scope: str = "admin",
    expires_delta: Optional[timedelta] = None,
) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode = {
        "exp": expire,
        "sub": str(user_id),
        "tenant_id": str(tenant_id),
        "iat": datetime.now(timezone.utc),
        "jti": uuid.uuid4().hex,
        "token_type": token_type,
        "scope": scope,
    }

    return jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )


def create_access_token(
    user_id: str,
    tenant_id: str,
    scope: str = "admin",
    expires_delta: Optional[timedelta] = None
) -> str:
    """Generate a JWT access token containing user ID, tenant ID, and scope claims."""
    return _create_token(
        user_id=user_id,
        tenant_id=tenant_id,
        token_type="access",
        scope=scope,
        expires_delta=expires_delta,
    )


def create_refresh_token(
    user_id: str,
    tenant_id: str,
    scope: str = "admin",
    expires_delta: Optional[timedelta] = None
) -> str:
    """Generate a JWT refresh token for exchanging into a new access token pair."""
    if expires_delta is None:
        expires_delta = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    return _create_token(
        user_id=user_id,
        tenant_id=tenant_id,
        token_type="refresh",
        scope=scope,
        expires_delta=expires_delta,
    )


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify a plain text password against its hash.
    """
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """
    Generate a password hash from plain text.
    """
    return pwd_context.hash(password)


def decode_token(token: str, expected_type: Optional[str] = None) -> Dict[str, Any]:
    """
    Decode and validate a JWT token. Returns empty dict if invalid/expired.
    Optionally enforce a token type claim such as 'access' or 'refresh'.
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except jwt.PyJWTError:
        return {}

    if expected_type and payload.get("token_type") != expected_type:
        return {}
    return payload
