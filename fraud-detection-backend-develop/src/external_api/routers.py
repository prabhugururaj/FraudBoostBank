from typing import Annotated
from fastapi import APIRouter, Depends
from starlette import status

from src.auth.auth import get_current_user
from src.external_api.dto.request import CreateExternalAPIRequest
from src.external_api.dto.response import ExternalAPIResponse
from src.external_api.service import ExternalAPIService, get_external_api_service
from src.user.dtos.responses.user_response import UserResponse

external_api_router = APIRouter(prefix="/external_api", tags=["External API"])

@external_api_router.post("", status_code=status.HTTP_201_CREATED)
async def create(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    payload: CreateExternalAPIRequest,
    external_api_service: ExternalAPIService  = Depends(get_external_api_service)
) -> ExternalAPIResponse: 
    return await external_api_service.create(payload)

