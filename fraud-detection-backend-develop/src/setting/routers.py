from typing import Annotated
from fastapi import APIRouter, Depends
from starlette import status

from src.setting.dtos.request import CreateSettingRequest
from src.setting.service import SettingService, get_setting_service


from src.auth.auth import get_current_user
from src.user.dtos.responses.user_response import UserResponse

setting_router = APIRouter(prefix="/config", tags=["Settings"])

@setting_router.post("", status_code=status.HTTP_201_CREATED)
async def create(
    payload: CreateSettingRequest,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    setting_service: SettingService = Depends(get_setting_service)
):
    await setting_service.create(payload)