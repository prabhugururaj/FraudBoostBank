from fastapi import APIRouter, Depends

from src.common.utils.custom_page import CustomPage
from src.transaction.dtos.request import FilterTransactionAIRequest, FilterTransactionRequest, TransactionRequest, UpdateFraudLevelRequest
from src.transaction.dtos.response import TransactionAIResponse, TransactionDetailResponse, TransactionResponse
from src.transaction.service import TransactionService, get_transaction_service
from starlette import status

from src.auth.auth import get_current_user, validate_api_key
from src.user.dtos.responses.user_response import UserResponse

transaction_router = APIRouter(prefix="/transactions", tags=["Transaction Management"])


@transaction_router.get("")
async def get_list_transactions(
    payload: FilterTransactionRequest = Depends(),
    current_user: UserResponse = Depends(get_current_user),
    transaction_service: TransactionService = Depends(get_transaction_service),
) -> CustomPage[TransactionResponse]:
    return await transaction_service.get_transactions(payload)

@transaction_router.get("/ai")
async def get_list_transactions_for_ai(
    payload: FilterTransactionAIRequest = Depends(),
    is_auth: bool = Depends(validate_api_key),
    transaction_service: TransactionService = Depends(get_transaction_service),
) -> CustomPage[TransactionAIResponse]:
    return await transaction_service.get_transactions_for_ai(payload)

@transaction_router.get("/{transaction_id}")
async def get_transaction_detail(
    transaction_id: int,
    current_user: UserResponse = Depends(get_current_user),
    transaction_service: TransactionService = Depends(get_transaction_service),
) -> TransactionDetailResponse:
    transaction, fraud_history = await transaction_service.get_transaction_detail(transaction_id)
    return TransactionDetailResponse.from_model(transaction=transaction, fraud_history=fraud_history)

@transaction_router.post("", status_code=status.HTTP_201_CREATED)
async def create_transaction(
    payload: TransactionRequest,
    # current_user: UserResponse = Depends(get_current_user),
    transaction_service: TransactionService = Depends(get_transaction_service),
) -> TransactionResponse:
    return await transaction_service.create_transaction(payload)


@transaction_router.put("/{transaction_id}",status_code=status.HTTP_201_CREATED)
async def update_transaction_flag(
    payload: UpdateFraudLevelRequest,
    transaction_id: int,
    current_user: UserResponse = Depends(get_current_user),
    transaction_service: TransactionService = Depends(get_transaction_service),
) -> TransactionResponse:
    return await transaction_service.update_transaction_flag(transaction_id, payload)
