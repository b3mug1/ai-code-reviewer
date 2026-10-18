from __future__ import annotations

from typing import Any, Optional

from fastapi import HTTPException, status
from fastapi.responses import JSONResponse


class AppException(Exception):
    """Base application exception."""
    def __init__(self, message: str, status_code: int = 400, detail: Any = None):
        self.message = message
        self.status_code = status_code
        self.detail = detail
        super().__init__(message)


class NotFoundException(AppException):
    def __init__(self, resource: str = "Resource", detail: Any = None):
        super().__init__(
            message=f"{resource} not found",
            status_code=status.HTTP_404_NOT_FOUND,
            detail=detail,
        )


class UnauthorizedException(AppException):
    def __init__(self, message: str = "Unauthorized", detail: Any = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail,
        )


class ForbiddenException(AppException):
    def __init__(self, message: str = "Access forbidden", detail: Any = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_403_FORBIDDEN,
            detail=detail,
        )


class ValidationException(AppException):
    def __init__(self, message: str, detail: Any = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=detail,
        )


class ConflictException(AppException):
    def __init__(self, message: str, detail: Any = None):
        super().__init__(
            message=message,
            status_code=status.HTTP_409_CONFLICT,
            detail=detail,
        )


class AIProviderUnavailableException(AppException):
    def __init__(self, detail: Any = None):
        super().__init__(
            message="Token Harbor is unavailable. Check its API key and service status.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detail,
        )


class ZipSecurityException(AppException):
    def __init__(self, message: str = "ZIP file failed security validation"):
        super().__init__(
            message=message,
            status_code=status.HTTP_400_BAD_REQUEST,
        )


class FileTooLargeException(AppException):
    def __init__(self, max_mb: int):
        super().__init__(
            message=f"File exceeds maximum allowed size of {max_mb} MB",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        )
