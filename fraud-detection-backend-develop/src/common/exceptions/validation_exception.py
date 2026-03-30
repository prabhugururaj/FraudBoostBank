from typing import Any, Dict, Optional
from starlette import status

from src.common.constants import BAD_REQUEST_MESSAGE


class BaseExceptionValidation(Exception):
    """Base exception class for all application exceptions."""

    def __init__(
        self,
        message: str,
        status_code: int = 500,
        detail: Optional[Dict[str, Any]] = None,
        error_code: str = "error",
    ):
        self.message = message
        self.status_code = status_code
        self.detail = detail or {}
        self.data = self.detail
        self.error_code = error_code
        super().__init__(self.message)



class BadRequestException(BaseExceptionValidation):
    def __init__(
        self,
        message: str = BAD_REQUEST_MESSAGE,
        detail: Optional[Dict[str, Any]] = None,
        error_code: str = "bad_request",
    ):
        super().__init__(
            message=message, status_code=status.HTTP_400_BAD_REQUEST, detail=detail, error_code=error_code
        )


class ValidationException(BaseExceptionValidation):
    def __init__(
        self,
        message: str,
        detail: Optional[Dict[str, Any]] = None,
        error_code: str = "validation",
    ):
        super().__init__(
            message=message, status_code=status.HTTP_400_BAD_REQUEST, detail=detail, error_code=error_code
        )

class NotFoundException(BaseExceptionValidation):
    """Exception raised when a resource is not found."""

    def __init__(
        self,
        message: str = "Resource not found",
        detail: Optional[Dict[str, Any]] = None,
        error_code: str = "not_found",
    ):
        super().__init__(
            message=message, status_code=status.HTTP_404_NOT_FOUND, detail=detail, error_code=error_code
        )
        
class ConnectionNotFound(BaseExceptionValidation):
    def __init__(
        self,
        message: str = "Connection not found",
        detail: Optional[Dict[str, Any]] = None,
        error_code: str = "connection_not_found",
    ):
        super().__init__(
            message=message, status_code=status.HTTP_404_NOT_FOUND, detail=detail, error_code=error_code
        )