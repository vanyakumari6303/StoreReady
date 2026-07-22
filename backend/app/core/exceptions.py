from typing import Any, Dict, Optional


class APIException(Exception):
    """
    Base class for custom application exceptions.
    Handled by the global exception handler to return structured JSON.
    """
    def __init__(
        self,
        status_code: int = 400,
        message: str = "An error occurred",
        error_code: str = "BAD_REQUEST",
        details: Optional[Any] = None,
    ):
        super().__init__(message)
        self.status_code = status_code
        self.message = message
        self.error_code = error_code
        self.details = details


class TenantNotFoundException(APIException):
    def __init__(self, message: str = "Tenant not found or header missing"):
        super().__init__(
            status_code=400,
            message=message,
            error_code="TENANT_NOT_FOUND",
        )


class AuthenticationException(APIException):
    def __init__(self, message: str = "Could not validate credentials"):
        super().__init__(
            status_code=401,
            message=message,
            error_code="AUTHENTICATION_FAILED",
        )


class AuthorizationException(APIException):
    def __init__(self, message: str = "Not authorized to access this resource"):
        super().__init__(
            status_code=403,
            message=message,
            error_code="AUTHORIZATION_FAILED",
        )


class NotFoundException(APIException):
    def __init__(self, message: str = "Requested resource not found"):
        super().__init__(
            status_code=404,
            message=message,
            error_code="RESOURCE_NOT_FOUND",
        )


class InternalServerErrorException(APIException):
    def __init__(self, message: str = "An internal server error occurred"):
        super().__init__(
            status_code=500,
            message=message,
            error_code="INTERNAL_SERVER_ERROR",
        )


class DomainException(APIException):
    def __init__(self, message: str = "A domain error occurred", status_code: int = 400, error_code: str = "DOMAIN_ERROR"):
        super().__init__(
            status_code=status_code,
            message=message,
            error_code=error_code,
        )


class SmsProviderException(DomainException):
    def __init__(self, message: str = "SMS provider error", details: Optional[Any] = None):
        super().__init__(
            message=message,
            status_code=502,
            error_code="SMS_PROVIDER_ERROR",
        )
        self.details = details

