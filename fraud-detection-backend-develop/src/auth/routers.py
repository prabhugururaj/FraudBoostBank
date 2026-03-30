from typing import Annotated

from fastapi import APIRouter, Depends

from src.auth.auth import get_current_user, get_current_admin
from src.auth.dtos.request.login_request import LoginRequest
from src.auth.dtos.request.register_request import RegisterRequest
from src.auth.dtos.response.token_response import TokenResponse
from src.auth.services.auth_service import AuthService, get_auth_service
from src.common.dtos.unauthorized_response import UnauthorizedResponse
from src.user.dtos.responses.user_response import UserResponse

auth_router = APIRouter(prefix="/auth", tags=["User Authentication"])

@auth_router.post(
    "/login",
    responses={401: {"description": "Unauthorized", "model": UnauthorizedResponse}},
    description="Login with email and password",
)
async def login(
    payload: LoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenResponse:
    return await auth_service.authenticate(payload.email, payload.password)

@auth_router.post(
    "/register",
    responses={401: {"description": "Unauthorized", "model": UnauthorizedResponse}},
    description="Register a new user",
)
async def register(
    payload: RegisterRequest,
    admin: Annotated[UserResponse, Depends(get_current_admin)],
    auth_service: AuthService = Depends(get_auth_service),
) -> TokenResponse:
    return await auth_service.register(payload)

@auth_router.get(
    "/me",
    responses={401: {"description": "Unauthorized", "model": UnauthorizedResponse}},
    description="Get current user",
)
async def get_me(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
) -> UserResponse:
    return current_user