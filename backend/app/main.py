import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from sqlalchemy import text

from app.api.v1.deps import get_db
from app.api.v1.router import api_router
from app.database import base  # noqa: F401
from app.core.config import settings
from app.core.exceptions import APIException
from app.core.logging import setup_logging
from app.core.security_headers import SecurityHeadersMiddleware
from app.core.sentry import init_sentry
from app.utils.responses import error_response, success_response


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    setup_logging()
    
    # Initialize Sentry
    if settings.SENTRY_DSN:
        init_sentry()
        logger.info("Sentry initialized")
    else:
        logger.info("Sentry DSN not configured, skipping Sentry initialization")
    
    logger.info("Starting up StoreReady API...")
    
    # Auto-adjust database enums for PostgreSQL if needed
    from app.database.session import engine
    try:
        async with engine.connect() as conn:
            if conn.dialect.name == "postgresql":
                # Set autocommit isolation level so we can run ALTER TYPE outside a transaction block
                conn = await conn.execution_options(isolation_level="AUTOCOMMIT")  # type: ignore[assignment]
                logger.info("Ensuring PostgreSQL sales_order_status type has all lowercase and uppercase values...")
                for val in ["pending_payment", "processing", "packed", "shipped", "delivered", "refunded",
                            "PENDING_PAYMENT", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED", "REFUNDED"]:
                    try:
                        await conn.execute(text(f"ALTER TYPE sales_order_status ADD VALUE IF NOT EXISTS '{val}'"))  # type: ignore[attr-defined]
                    except Exception as enum_err:
                        logger.debug(f"Could not add enum value '{val}' directly: {enum_err}")
                # Ensure user_role enum has CUSTOMER (uppercase) for customer storefront users
                logger.info("Ensuring PostgreSQL user_role enum has CUSTOMER value...")
                try:
                    await conn.execute(text("ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'CUSTOMER'"))  # type: ignore[attr-defined]
                except Exception as enum_err:
                    logger.debug(f"Could not add user_role CUSTOMER value: {enum_err}")
    except Exception as db_err:
        logger.warning(f"Lifespan DB setup check warning: {db_err}")

    if settings.START_SCHEDULER:
        from app.services.job_scheduler import scheduler
        await scheduler.start()

    # Populate images for any existing products missing images in database in background task
    async def _async_populate_images():
        try:
            from app.database.session import AsyncSessionLocal
            from app.services.image_search_service import populate_missing_product_images
            async with AsyncSessionLocal() as db_session:
                updated_count = await populate_missing_product_images(db_session)
                if updated_count > 0:
                    logger.info(f"Auto-populated missing product images for {updated_count} existing database products.")
        except Exception as img_err:
            logger.warning(f"Auto-populate product images check warning: {img_err}")

    import asyncio
    asyncio.create_task(_async_populate_images())

    yield
    # Shutdown actions
    logger.info("Shutting down StoreReady API...")
    if settings.START_SCHEDULER:
        from app.services.job_scheduler import scheduler
        await scheduler.shutdown()
    from app.database.redis import close_redis_pool
    await close_redis_pool()


app = FastAPI(
    title=settings.PROJECT_NAME,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# Security Headers Middleware (HSTS, CSP, etc.)
app.add_middleware(SecurityHeadersMiddleware)



from starlette.datastructures import Headers

class TrailingSlashMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope["path"]
        
        # Check if the current path matches any route
        matched = False
        from starlette.routing import Match
        for route in app.routes:
            test_scope = dict(scope)
            match, _ = route.matches(test_scope)
            if match != Match.NONE:
                matched = True
                break

        if not matched:
            # If not matched, try toggling the trailing slash
            alternative_path = path[:-1] if path.endswith("/") else path + "/"
            
            # Check if alternative path matches any route
            for route in app.routes:
                test_scope = dict(scope)
                test_scope["path"] = alternative_path
                match, _ = route.matches(test_scope)
                if match != Match.NONE:
                    scope["path"] = alternative_path
                    if "raw_path" in scope:
                        scope["raw_path"] = alternative_path.encode()
                    break

        await self.app(scope, receive, send)

class LoggingASGIMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        import uuid
        start_time = time.perf_counter()
        headers = Headers(scope=scope)
        request_id = headers.get("X-Request-ID") or str(uuid.uuid4())
        tenant_id = headers.get("X-Tenant-ID", "N/A")
        method = scope["method"]
        path = scope["path"]
        endpoint = f"{method} {path}"

        if "state" not in scope:
            scope["state"] = {}
        scope["state"]["request_id"] = request_id
        scope["state"]["tenant_id"] = tenant_id
        scope["state"]["user_id"] = None

        # Bind initial log context
        req_logger = logger.bind(
            request_id=request_id,
            tenant_id=tenant_id,
            user_id=None,
            endpoint=endpoint
        )
        req_logger.info(f"Incoming Request: {endpoint} | Tenant: {tenant_id}")

        status_code = [200]

        async def send_wrapper(message):
            if message["type"] == "http.response.start":
                status_code[0] = message["status"]
                
                # Retrieve existing headers from the message
                headers_list = list(message.get("headers", []))
                duration_ms = (time.perf_counter() - start_time) * 1000
                headers_list.append((b"x-process-time", f"{duration_ms:.2f}ms".encode()))
                headers_list.append((b"x-request-id", request_id.encode()))
                message["headers"] = headers_list
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
            duration_ms = (time.perf_counter() - start_time) * 1000
            user_id = scope["state"].get("user_id")
            
            res_logger = logger.bind(
                request_id=request_id,
                tenant_id=tenant_id,
                user_id=user_id,
                endpoint=endpoint,
                execution_time_ms=round(duration_ms, 2),
                status_code=status_code[0]
            )
            res_logger.info(
                f"Request Completed: {endpoint} | Tenant: {tenant_id} | Status: {status_code[0]} | Duration: {duration_ms:.2f}ms"
            )
        except Exception as e:
            duration_ms = (time.perf_counter() - start_time) * 1000
            user_id = scope["state"].get("user_id")
            err_logger = logger.bind(
                request_id=request_id,
                tenant_id=tenant_id,
                user_id=user_id,
                endpoint=endpoint,
                execution_time_ms=round(duration_ms, 2),
                status_code=500
            )
            err_logger.error(
                f"Request Failed: {endpoint} | Tenant: {tenant_id} | Error: {str(e)} | Duration: {duration_ms:.2f}ms"
            )
            raise e

app.add_middleware(LoggingASGIMiddleware)
app.add_middleware(TrailingSlashMiddleware)

# CORS Configuration - added LAST so it is outermost and adds headers on ALL responses
print("CORS ORIGINS:", settings.BACKEND_CORS_ORIGINS)
origins = [str(origin) for origin in settings.BACKEND_CORS_ORIGINS] + [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(origins)),
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Exception Handlers
@app.exception_handler(APIException)
async def api_exception_handler(request: Request, exc: APIException):
    """
    Handle application-specific exceptions.
    """
    logger.warning(
        f"API Error ({exc.error_code}): {exc.message} | Details: {exc.details}"
    )
    return error_response(
        message=exc.message,
        error_code=exc.error_code,
        details=exc.details,
        status_code=exc.status_code,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Handle Pydantic/FastAPI request validation errors.
    """
    details = exc.errors()
    # Filter validation details for cleaner developer/client display
    formatted_details = [
        {"field": " -> ".join(map(str, d["loc"])), "msg": d["msg"], "type": d["type"]}
        for d in details
    ]
    logger.warning(f"Validation Error: {formatted_details}")
    return error_response(
        message="Request body or parameter validation failed",
        error_code="VALIDATION_ERROR",
        details=formatted_details,
        status_code=422,
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """
    Fallback exception handler for unhandled errors.
    """
    logger.exception("An unhandled exception occurred")
    return error_response(
        message="An unexpected server error occurred",
        error_code="INTERNAL_SERVER_ERROR",
        status_code=500,
    )


# Root Health Check Endpoint
@app.get("/health", tags=["health"])
async def root_health_check():
    """
    Global root health check. Returns service status.
    """
    return success_response(
        data={
            "status": "healthy",
            "service": settings.PROJECT_NAME,
            "environment": settings.ENVIRONMENT,
        }
    )
# Liveness Health Check Endpoint
@app.get("/health/liveness", tags=["health"])
async def liveness_check():
    """
    Liveness check probe. Returns 200 immediately to confirm the container is alive.
    """
    return success_response(
        data={
            "status": "alive",
            "service": settings.PROJECT_NAME,
        }
    )


# Readiness Health Check Endpoint
@app.get("/health/readiness", tags=["health"])
async def readiness_check():
    """
    Readiness check probe. Verifies database and redis connectivity.
    """
    from app.database.session import engine
    from app.database.redis import get_redis_client
    from sqlalchemy import text

    overall_healthy = True
    checks = {}

    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        checks["database"] = "healthy"
    except Exception as e:
        checks["database"] = f"unhealthy: {str(e)}"
        overall_healthy = False

    try:
        redis_client = await get_redis_client()
        await redis_client.ping()
        checks["redis"] = "healthy"
    except Exception as e:
        checks["redis"] = f"unhealthy: {str(e)}"
        overall_healthy = False

    status_code = 200 if overall_healthy else 503
    return success_response(
        data={
            "status": "ready" if overall_healthy else "not_ready",
            "checks": checks,
        },
        status_code=status_code,
    )


# Detailed Health Check Endpoint
@app.get("/health/detailed", tags=["health"])
async def detailed_health_check():
    """
    Detailed health check including database, Redis, and dependencies.
    """
    from app.database.session import engine
    from app.database.redis import get_redis_client
    from sqlalchemy import text
    
    checks = {}
    overall_healthy = True
    
    # Database check
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        checks["database"] = {"status": "healthy", "details": "Connection successful"}
    except Exception as e:
        checks["database"] = {"status": "unhealthy", "details": str(e)}
        overall_healthy = False
    
    # Redis check
    try:
        redis_client = await get_redis_client()
        await redis_client.ping()
        checks["redis"] = {"status": "healthy", "details": "Connection successful"}
    except Exception as e:
        checks["redis"] = {"status": "unhealthy", "details": str(e)}
        overall_healthy = False
    
    # Sentry check
    if settings.SENTRY_DSN:
        try:
            import sentry_sdk
            sentry_sdk.capture_message("Health check ping", level="info")
            checks["sentry"] = {"status": "healthy", "details": "Configured and reachable"}
        except Exception as e:
            checks["sentry"] = {"status": "degraded", "details": str(e)}
    else:
        checks["sentry"] = {"status": "not_configured", "details": "SENTRY_DSN not set"}
    
    status_code = 200 if overall_healthy else 503
    
    return success_response(
        data={
            "status": "healthy" if overall_healthy else "degraded",
            "service": settings.PROJECT_NAME,
            "environment": settings.ENVIRONMENT,
            "checks": checks,
        },
        status_code=status_code,
    )


# Register Versioned API Router (Reload Triggered)
app.include_router(api_router, prefix=settings.API_V1_STR)
