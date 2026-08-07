from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response
from app.core.config import settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Middleware to add security headers to all responses."""

    def __init__(self, app, csp_policy: str | None = None):
        super().__init__(app)
        self.csp_policy = csp_policy or self._default_csp_policy()

    def _default_csp_policy(self) -> str:
        """Default Content Security Policy for the API."""
        return (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://*.google.com https://*.gstatic.com https://checkout.razorpay.com https://*.razorpay.com; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com https://*.google.com; "
            "font-src 'self' https://fonts.gstatic.com data:; "
            "img-src 'self' data: blob: https:; "
            "connect-src 'self' https: wss: http://127.0.0.1:8000 http://localhost:8000 https://accounts.google.com https://*.google.com https://checkout.razorpay.com https://api.razorpay.com https://*.razorpay.com; "
            "frame-src 'self' https://accounts.google.com https://*.google.com https://checkout.razorpay.com https://api.razorpay.com https://*.razorpay.com; "
            "frame-ancestors 'self'; "
            "base-uri 'self'; "
            "form-action 'self'"
        )

    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)

        # Strict Transport Security (HSTS) - only in production with HTTPS
        if settings.ENVIRONMENT == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"

        # Content Security Policy
        response.headers["Content-Security-Policy"] = self.csp_policy

        # Prevent MIME type sniffing
        response.headers["X-Content-Type-Options"] = "nosniff"

        # Referrer Policy
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"

        # X-Frame-Options
        response.headers["X-Frame-Options"] = "SAMEORIGIN"

        # X-XSS-Protection
        response.headers["X-XSS-Protection"] = "1; mode=block"

        # Permissions Policy
        response.headers["Permissions-Policy"] = (
            "accelerometer=(), camera=(), geolocation=(), gyroscope=(), "
            "magnetometer=(), microphone=(), payment=(), usb=()"
        )

        # Cross-Origin Opener Policy (same-origin-allow-popups for OAuth popups)
        response.headers["Cross-Origin-Opener-Policy"] = "same-origin-allow-popups"

        # Cross-Origin Resource Policy
        response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"

        # Remove server header for security
        if "server" in response.headers:
            del response.headers["server"]

        return response