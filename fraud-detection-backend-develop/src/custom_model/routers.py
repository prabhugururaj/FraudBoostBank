from typing import Annotated
from starlette import status
from fastapi import APIRouter, Depends

from src.auth.auth import get_current_user
from src.custom_model.dto.request import CreateCustomModelRequest
from src.custom_model.dto.response import CustomModelResponse
from src.custom_model.service import ModelService, get_model_service
from src.user.dtos.responses.user_response import UserResponse

models_router = APIRouter(prefix="/models", tags=["Model Management"])

@models_router.get("", status_code=status.HTTP_200_OK)
async def get_list(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    model_service: ModelService = Depends(get_model_service)
) -> list[CustomModelResponse]:
    return await model_service.get_rules()

@models_router.post("", status_code=status.HTTP_201_CREATED)
async def create(
    payload: CreateCustomModelRequest,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    model_service: ModelService = Depends(get_model_service)
) -> CustomModelResponse:
    return await model_service.create(payload)
