import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from sqlalchemy import text

from app.api.v1.deps import get_db
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.exceptions import APIException
from app.core.logging import setup_logging
from app.utils.responses import error_response, success_response


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup actions
    setup_logging()
    logger.info("Starting up StoreReady API...")
    yield
    # Shutdown actions
    logger.info("Shutting down StoreReady API...")


app = FastAPI(
    title=settings.PROJECT_NAME,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

# CORS Configuration
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


# Custom Logging Middleware
@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start_time = time.perf_counter()

    tenant_id = request.headers.get("X-Tenant-ID", "N/A")
    method = request.method
    path = request.url.path
    client_host = request.client.host if request.client else "unknown"

    logger.info(
        f"Incoming Request: {method} {path} | Tenant: {tenant_id} | Client: {client_host}"
    )

    try:
        response = await call_next(request)
        duration_ms = (time.perf_counter() - start_time) * 1000
        response.headers["X-Process-Time"] = f"{duration_ms:.2f}ms"

        logger.info(
            f"Request Completed: {method} {path} | Tenant: {tenant_id} | Status: {response.status_code} | Duration: {duration_ms:.2f}ms"
        )
        return response
    except Exception as e:
        duration_ms = (time.perf_counter() - start_time) * 1000
        logger.error(
            f"Request Failed: {method} {path} | Tenant: {tenant_id} | Error: {str(e)} | Duration: {duration_ms:.2f}ms"
        )
        raise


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


# Register Versioned API Router
app.include_router(api_router, prefix=settings.API_V1_STR)
