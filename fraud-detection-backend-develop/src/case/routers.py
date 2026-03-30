
from typing import Annotated
from fastapi import APIRouter, Depends
from starlette import status

from src.case.dtos.response import CaseDetailReponse, CreateCaseResponse
from src.common.utils.custom_page import CustomPage

from .dtos.request import CaseRequest, FilterCaseRequest, UpdateCaseRequest
from src.case.service import CaseService, get_case_service
from src.auth.auth import get_current_admin, get_current_user
from src.user.dtos.responses.user_response import UserResponse

case_router = APIRouter(prefix="/cases", tags=["Case Management"])

@case_router.post("", status_code=status.HTTP_201_CREATED)
async def create_case(
    payload: CaseRequest,
    case_service: CaseService = Depends(get_case_service),
):
    """Create a case from merchant verification or other external sources."""
    return await case_service.create_case(payload)

@case_router.get("",status_code=status.HTTP_200_OK)
async def get_list_case(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    payload: FilterCaseRequest = Depends(),
    case_service: CaseService = Depends(get_case_service)
) ->  CustomPage[CreateCaseResponse]:
    return await case_service.get_list_cases(current_user, payload)

@case_router.get("/{case_id}", status_code=status.HTTP_200_OK)
async def get_case_detail(
    case_id: int,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    case_service: CaseService = Depends(get_case_service)
)-> CaseDetailReponse:
    return await case_service.get_case_detail(case_id)

@case_router.put("/{case_id}", status_code=status.HTTP_201_CREATED)
async def update_case(
    case_id: int,
    payload: UpdateCaseRequest,
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    case_service: CaseService = Depends(get_case_service)
)-> CreateCaseResponse:
    return await case_service.update_case(case_id, payload)



    
