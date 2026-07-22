import time
import logging
from typing import Dict, List
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)

# In-memory rate limiting fallbacks (Redis backed when available)
_send_otp_requests: Dict[str, List[float]] = {}
_verify_otp_attempts: Dict[str, List[float]] = {}

WINDOW_SECONDS = 15 * 60  # 15 minutes
MAX_SEND_REQUESTS = 5
MAX_VERIFY_ATTEMPTS = 5


def check_send_otp_rate_limit(phone: str) -> None:
    now = time.time()
    timestamps = _send_otp_requests.get(phone, [])
    # Filter timestamps within 15 mins window
    recent = [t for t in timestamps if now - t < WINDOW_SECONDS]
    _send_otp_requests[phone] = recent

    if len(recent) >= MAX_SEND_REQUESTS:
        logger.warning(f"OTP send rate limit exceeded for phone: {phone}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many OTP requests. Please wait 15 minutes before requesting again."
        )

    _send_otp_requests[phone].append(now)


def check_verify_otp_rate_limit(phone: str) -> None:
    now = time.time()
    timestamps = _verify_otp_attempts.get(phone, [])
    recent = [t for t in timestamps if now - t < WINDOW_SECONDS]
    _verify_otp_attempts[phone] = recent

    if len(recent) >= MAX_VERIFY_ATTEMPTS:
        logger.warning(f"OTP verify rate limit exceeded for phone: {phone}")
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed verification attempts. Please wait 15 minutes before trying again."
        )

    _verify_otp_attempts[phone].append(now)


def clear_otp_rate_limit(phone: str) -> None:
    _send_otp_requests.pop(phone, None)
    _verify_otp_attempts.pop(phone, None)
