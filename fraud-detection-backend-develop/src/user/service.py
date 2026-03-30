from fastapi import Depends

from src.auth.enums import RoleEnum
from src.common.services import BaseService
from src.user.dtos.request import FilterUsersRequest
from src.user.user_repository import UserRepository, get_user_repository


class UserService(BaseService):
    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository
    
    async def get_users(self, payload: FilterUsersRequest):
        return await self.user_repository.get_all(keyword=payload.search, role=RoleEnum.USER)
    
    async def delete_user(self, user_id: int):
        return await self.user_repository.delete(user_id)

async def get_user_service(
    user_repository: UserRepository = Depends(get_user_repository),
) -> UserService:
    return UserService(user_repository)