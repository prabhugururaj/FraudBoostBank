from fastapi import Depends

from src.auth.bcrypt import Bcrypt
from src.auth.dtos.request.register_request import RegisterRequest
from src.auth.dtos.response.token_response import TokenResponse
from src.auth.jwt_token import (
    create_access_token,
    create_refresh_token,
)
from src.common.constants import EMAIL_OR_PASSWORD_IS_INCORRECT
from src.common.exceptions.validation_exception import BadRequestException
from src.common.services import BaseService
from src.user.models import User
from src.user.user_repository import UserRepository, get_user_repository


class AuthService(BaseService):
    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository
    
    @staticmethod
    def _generate_token(email: str) -> TokenResponse:
        return TokenResponse(
            access_token=create_access_token(email),
            refresh_token=create_refresh_token(email),
            token_type="bearer",
        )

    async def authenticate(
        self, email: str, password: str
    ) -> TokenResponse:
        user: User = await self.get_user_by_email(email)

        if not user or not Bcrypt().verify_password(password, user.password):
            raise BadRequestException(EMAIL_OR_PASSWORD_IS_INCORRECT)

        user_token = self._generate_token(email)

        return user_token
    
    async def register(
        self, payload: RegisterRequest
    ) -> TokenResponse:
        try:
            await self.user_repository.create(
                    email=payload.email,
                    first_name=payload.first_name,
                    last_name=payload.last_name,
                    role=payload.role,
                    password=payload.password
            )

            user_token = self._generate_token(payload.email)
            return user_token
        except Exception as e:
            raise e
        
    async def get_user_by_email(self, email: str) -> User:
        try:
            return await self.user_repository.get_by_email(email=email)
        except Exception as e:
            raise e

async def get_auth_service(
    user_repository: UserRepository = Depends(get_user_repository),
) -> AuthService:
    return AuthService(user_repository)