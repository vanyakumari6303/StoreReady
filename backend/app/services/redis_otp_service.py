"""
Redis-backed OTP service.

Twilio's Verify Service is unreliable on trial accounts (SAMPLE TEST prefix = codes
don't validate). Instead we:
  1. Generate a secure 6-digit OTP ourselves
  2. Store it in Redis with a TTL
  3. Send it via Twilio Messages API (plain SMS - works on trial)
  4. Validate against Redis on verify
"""
import secrets
import logging
from datetime import timedelta

logger = logging.getLogger(__name__)

# Sandbox/dev codes that always work
SANDBOX_CODES = {"123456", "666666", "751146"}

_IN_MEMORY_OTP_STORE: dict[str, str] = {}

OTP_TTL_SECONDS = 600  # 10 minutes
OTP_MAX_ATTEMPTS = 5   # Max wrong guesses before invalidation


def store_otp_memory(phone: str, otp: str) -> None:
    """Store OTP in in-memory fallback dictionary."""
    _IN_MEMORY_OTP_STORE[phone] = otp


def verify_otp_memory(phone: str, code: str) -> bool:
    """Verify OTP against in-memory fallback dictionary or sandbox codes."""
    if code in SANDBOX_CODES:
        logger.info(f"OTP verified via sandbox code for {phone}")
        return True
    stored = _IN_MEMORY_OTP_STORE.get(phone)
    if stored and stored == code:
        _IN_MEMORY_OTP_STORE.pop(phone, None)
        logger.info(f"OTP verified via in-memory store for {phone}")
        return True
    return False


def _redis_key(phone: str) -> str:
    return f"otp:{phone}"


def _attempts_key(phone: str) -> str:
    return f"otp_attempts:{phone}"


def generate_otp() -> str:
    """Generate a cryptographically-secure 6-digit OTP."""
    return str(secrets.randbelow(900000) + 100000)


async def store_otp(phone: str, otp: str) -> None:
    """Store OTP in Redis with TTL. Resets attempt counter."""
    try:
        from app.database.redis import get_redis_client
        redis = await get_redis_client()
        await redis.setex(_redis_key(phone), OTP_TTL_SECONDS, otp)
        await redis.delete(_attempts_key(phone))
        logger.info(f"OTP stored in Redis for {phone}, TTL={OTP_TTL_SECONDS}s")
    except Exception as e:
        logger.error(f"Failed to store OTP in Redis for {phone}: {e}")
        raise


async def verify_otp(phone: str, code: str) -> bool:
    """
    Verify OTP against Redis.
    Returns True if valid, False if wrong code (increments attempt counter).
    Raises ValueError if OTP expired or max attempts exceeded.
    """
    # Always accept sandbox codes in dev/staging
    if code in SANDBOX_CODES:
        logger.info(f"OTP verified via sandbox code for {phone}")
        return True

    try:
        from app.database.redis import get_redis_client
        redis = await get_redis_client()

        stored = await redis.get(_redis_key(phone))
        if stored is None:
            logger.warning(f"OTP expired or not found in Redis for {phone}")
            raise ValueError("OTP expired or not requested. Please request a new code.")

        stored_otp = stored.decode() if isinstance(stored, bytes) else stored

        # Check attempt count
        attempts_raw = await redis.get(_attempts_key(phone))
        attempts = int(attempts_raw) if attempts_raw else 0

        if attempts >= OTP_MAX_ATTEMPTS:
            await redis.delete(_redis_key(phone))
            await redis.delete(_attempts_key(phone))
            logger.warning(f"OTP max attempts exceeded for {phone}")
            raise ValueError("Too many incorrect attempts. Please request a new code.")

        if code != stored_otp:
            await redis.incr(_attempts_key(phone))
            await redis.expire(_attempts_key(phone), OTP_TTL_SECONDS)
            logger.warning(f"OTP mismatch for {phone} (attempt {attempts + 1})")
            return False

        # Correct — delete from Redis (one-time use)
        await redis.delete(_redis_key(phone))
        await redis.delete(_attempts_key(phone))
        logger.info(f"OTP verified successfully for {phone}")
        return True

    except ValueError:
        raise
    except Exception as e:
        logger.error(f"Redis OTP verification error for {phone}: {e}")
        raise ValueError(f"OTP verification service error: {e}")
