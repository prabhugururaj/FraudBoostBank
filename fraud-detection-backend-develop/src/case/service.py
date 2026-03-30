

from fastapi import Depends
from src.case.dtos.request import FilterCaseRequest, UpdateCaseRequest
from src.case.dtos.response import CaseDetailReponse
from src.case.models import Case
from src.case.repository import get_case_repository
from src.common.services import BaseService
from src.fraud_history.repository import FraudHistoryRepository, get_fraud_history_repository
from src.transaction.repository import TransactionRepository, get_transaction_repository
from src.user.dtos.responses.user_response import UserResponse
from src.user.user_repository import UserRepository, get_user_repository
from .repository import CaseRepository


class CaseService(BaseService):
    def __init__(self, case_repository: CaseRepository, user_repository: UserRepository, transaction_repository: TransactionRepository, fraud_history_repository: FraudHistoryRepository):
        self.case_repository = case_repository
        self.user_repository = user_repository
        self.transaction_repository = transaction_repository
        self.fraud_history_repository = fraud_history_repository

    async def create_case(self, payload):
        return await self.case_repository.create_case(payload)

    async def get_list_cases(self, current_user: UserResponse, payload:FilterCaseRequest):
        try: 
            return await self.case_repository.get_list_cases(current_user, keyword=payload.search, status=payload.status)
        except Exception as e:
            raise e
        
    async def update_case(self, case_id: int, payload: UpdateCaseRequest):
        case: Case = await self.case_repository.get_case_by_id(case_id)

        for field in ("user_id", "case_name", "priority", "status", "subject"):
            setattr(case, field, getattr(payload, field))
            
        return await self.case_repository._update_one(case)
    
    async def get_case_detail(self, case_id: int) -> CaseDetailReponse:
        try:
            case: Case = await self.case_repository.get_case_by_id(case_id)

            transactions = await self.transaction_repository.get_transaction_by_case(case)

            rule_summary = None
            if case.rule:
                rule_summary = {
                    "id": case.rule.id,
                    "decision_function_name": case.rule.decision_function_name,
                    "rule_params": case.rule.rule_params,
                    "is_use_ml_score": case.rule.is_use_ml_score,
                }

            response = CaseDetailReponse(
                id=case.id,
                case_name=case.case_name,
                subject=case.subject,
                aggregation_field=case.aggregation_field,
                user=case.user,
                transactions=transactions,
                updated_at=case.updated_at,
                rule=rule_summary,
            )

            return response
        
        except Exception as e:
            raise e

async def get_case_service(
    case_repository: CaseRepository = Depends(get_case_repository),
    user_repository: UserRepository = Depends(get_user_repository),
    transaction_repository: TransactionRepository = Depends(get_transaction_repository),
    fraud_history_repository: FraudHistoryRepository = Depends(get_fraud_history_repository),
) -> CaseService:
    return CaseService(case_repository, user_repository, transaction_repository, fraud_history_repository)