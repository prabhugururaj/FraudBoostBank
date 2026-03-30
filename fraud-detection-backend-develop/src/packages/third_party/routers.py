from typing import Annotated

from fastapi import APIRouter, Depends
from src.packages.third_party.client import ThirdPartyClient

from src.auth.auth import get_current_admin
from src.user.dtos.responses.user_response import UserResponse

third_party_router = APIRouter(prefix="/clients", tags=["Third Party"])

@third_party_router.get("")
async def get_labels(
    current_user: Annotated[UserResponse, Depends(get_current_admin)],
    third_party_client: ThirdPartyClient = Depends()
):
    return third_party_client.get_input_labels()