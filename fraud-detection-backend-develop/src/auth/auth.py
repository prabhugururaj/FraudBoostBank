from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer, APIKeyHeader
from jose import JWTError

from src.auth.enums import RoleEnum
from src.auth.exceptions import (
    CREDENTIALS_EXCEPTION,
    FORBIDDEN_EXCEPTION,
    INVALID_ACCESS_TOKEN_EXCEPTION,
)
from src.auth.jwt_token import get_email_from_token
from src.auth.services.auth_service import AuthService, get_auth_service
from src.common.settings import Settings
from src.user.dtos.responses.user_response import UserResponse
from src.user.models import User

settings = Settings()

user_http_bearer = HTTPBearer(scheme_name="User Authorization")
api_key_header = APIKeyHeader(scheme_name="AI API key header", name="X-API-Key", auto_error=False)


def validate_user(user: User):
    if not user:        
        raise CREDENTIALS_EXCEPTION
    return user


async def get_current_user(
    token: Annotated[
        HTTPAuthorizationCredentials,
        Depends(HTTPBearer(scheme_name="User Authorization", auto_error=False)),
    ],
    auth_service: AuthService = Depends(get_auth_service),
) -> User:
    if not token or not token.credentials.strip():
        raise INVALID_ACCESS_TOKEN_EXCEPTION
    
    try:
        email: str = get_email_from_token(token.credentials)
    except JWTError:
        raise CREDENTIALS_EXCEPTION
    
    user: User = await auth_service.get_user_by_email(email=email)
    validate_user(user)

    return user

async def validate_api_key(
    api_key: str = Depends(api_key_header)
) -> User:
    if not api_key or api_key != settings.AI_API_KEY:
        raise INVALID_ACCESS_TOKEN_EXCEPTION
    
async def get_current_admin(user: User = Depends(get_current_user)) -> UserResponse:
    if user.role != RoleEnum.ADMIN:
        raise FORBIDDEN_EXCEPTION
    return user