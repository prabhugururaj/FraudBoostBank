from typing import Annotated

from fastapi import APIRouter, Depends
from src.common.utils.custom_page import CustomPage
from src.rule.dtos.response import CheckRuleResponse, RuleResponse
from src.rule.service import RuleService, get_rule_service
from starlette import status

from src.auth.auth import get_current_admin, get_current_user
from src.rule.dtos.request import CheckRuleRequest, CreateRuleRequest, UpdateRuleRequest
from src.user.dtos.responses.user_response import UserResponse

rule_router = APIRouter(prefix="/rules", tags=["Rule Management"])


@rule_router.get("")
async def get_list(
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    rule_service: RuleService = Depends(get_rule_service)
) -> CustomPage[RuleResponse]:
    return await rule_service.get_rules()

@rule_router.get("/{rule_id}")
async def get_detail(
    rule_id: int,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    rule_service: RuleService = Depends(get_rule_service)
) -> RuleResponse:
    return await rule_service.get_rule(rule_id)

@rule_router.post("", status_code=status.HTTP_201_CREATED)
async def create(
    payload: CreateRuleRequest,
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    rule_service: RuleService = Depends(get_rule_service)
):
    await rule_service.create(payload)
    
@rule_router.put("/{rule_id}", status_code=status.HTTP_201_CREATED)
async def update(
    rule_id: int,
    payload: UpdateRuleRequest,
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    rule_service: RuleService = Depends(get_rule_service)
):
    await rule_service.update(rule_id, payload)
    
@rule_router.post("/check", status_code=status.HTTP_201_CREATED)
async def check_rule(
    payload: CheckRuleRequest,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    rule_service: RuleService = Depends(get_rule_service)
):
    await rule_service.check_rule(payload)
    return CheckRuleResponse(is_rule=True)
    
@rule_router.delete("/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    rule_id: int,
    current_user: Annotated[UserResponse, Depends(get_current_user)],
    rule_service: RuleService = Depends(get_rule_service)
):
    await rule_service.delete(rule_id)