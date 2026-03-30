from typing import Annotated

from fastapi import APIRouter, Depends
from starlette import status

from src.auth.auth import get_current_admin
from src.common.dtos.unauthorized_response import UnauthorizedResponse
from src.user.dtos.request import FilterUsersRequest
from src.user.dtos.responses.user_response import UserResponse
from src.user.service import UserService, get_user_service

user_router = APIRouter(prefix="/users", tags=["User Management"])

@user_router.get(
    "",
    responses={401: {"description": "Unauthorized", "model": UnauthorizedResponse}},
    description="Get list users",
)
async def get_users(
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    payload: FilterUsersRequest = Depends(),
    user_service: UserService = Depends(get_user_service),
) -> list[UserResponse]:
    return await user_service.get_users(payload) 

@user_router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_user(
    user_id: int,
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    user_service: UserService = Depends(get_user_service),
):
    await user_service.delete_user(user_id) 