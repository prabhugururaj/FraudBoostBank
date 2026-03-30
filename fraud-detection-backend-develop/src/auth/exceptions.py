from fastapi import HTTPException, status

from src.common.constants import (
    INVALID_ACCESS_TOKEN,
    INVALID_AUTHORIZATION,
    PERMISSION_DENIED,
)

CREDENTIALS_EXCEPTION: HTTPException = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail=INVALID_AUTHORIZATION,
)

INVALID_ACCESS_TOKEN_EXCEPTION: HTTPException = HTTPException(
    status_code=status.HTTP_403_FORBIDDEN, detail=INVALID_ACCESS_TOKEN
)

PERMISSION_DENIED_EXCEPTION: HTTPException = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED, detail=PERMISSION_DENIED
)

FORBIDDEN_EXCEPTION: HTTPException = HTTPException(
    status_code=status.HTTP_403_FORBIDDEN, detail=INVALID_AUTHORIZATION
)