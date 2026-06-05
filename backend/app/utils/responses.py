from typing import Any, Dict, Generic, Optional, TypeVar
from fastapi.responses import JSONResponse
from pydantic import BaseModel

T = TypeVar("T")


class APIResponse(BaseModel, Generic[T]):
    """
    Standard envelope for all API responses.
    """
    success: bool
    data: Optional[T] = None
    error: Optional[Dict[str, Any]] = None
    meta: Optional[Dict[str, Any]] = None


def success_response(
    data: Any = None,
    meta: Optional[Dict[str, Any]] = None,
    status_code: int = 200,
) -> JSONResponse:
    """
    Create a success JSONResponse wrapped in the global structure.
    """
    response_data = {
        "success": True,
        "data": data,
        "error": None,
        "meta": meta,
    }
    # Validate structure using the Pydantic schema (optional but recommended for correctness)
    # JSONResponse serializes it directly
    return JSONResponse(content=response_data, status_code=status_code)


def error_response(
    message: str,
    error_code: str = "BAD_REQUEST",
    details: Optional[Any] = None,
    status_code: int = 400,
) -> JSONResponse:
    """
    Create an error JSONResponse wrapped in the global structure.
    """
    response_data = {
        "success": False,
        "data": None,
        "error": {
            "code": error_code,
            "message": message,
            "details": details,
        },
        "meta": None,
    }
    return JSONResponse(content=response_data, status_code=status_code)
