from typing import Annotated
from fastapi import APIRouter, Depends
from starlette import status

from src.auth.auth import get_current_user
from src.dashboard.dto.response import DashboardInfoResponse
from src.dashboard.service import DashboardService, get_dashboard_service
from src.user.dtos.responses.user_response import UserResponse

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@dashboard_router.get("", status_code=status.HTTP_200_OK)
async def dashboard_info(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    dashboard_service: DashboardService = Depends(get_dashboard_service)
) -> DashboardInfoResponse:
    return await dashboard_service.dashboard_info()