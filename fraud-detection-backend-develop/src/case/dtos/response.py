from typing import Any, Optional
from src.case.enums import CasePriority, CaseStatus
from src.common.dtos.camel_request_response import CamelModel
from src.rule.dtos.request import AggregationFieldRequest
from src.transaction.dtos.response import TransactionResponse


class User(CamelModel):
    id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: str

class RuleSummary(CamelModel):
    id: int
    decision_function_name: Optional[str] = None
    rule_params: Optional[Any] = None
    is_use_ml_score: Optional[bool] = None

class CreateCaseResponse(CamelModel):
    id: int
    case_name: Optional[str] = None
    subject: Optional[str] = None
    aggregation_field: AggregationFieldRequest
    status: Optional[CaseStatus] = None
    priority: Optional[CasePriority] = None
    user: Optional[User] = None
    updated_at: Any
    rule: Optional[RuleSummary] = None

class CaseDetailReponse(CreateCaseResponse):
    
    transactions: list[TransactionResponse]

    class Config:
        from_attributes = True