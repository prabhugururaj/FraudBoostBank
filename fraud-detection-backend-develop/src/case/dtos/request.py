from typing import Optional
from src.case.enums import CasePriority, CaseStatus
from src.common.dtos.camel_request_response import CamelModel
from src.rule.dtos.request import AggregationFieldRequest

class CaseRequest(CamelModel):
    case_name: Optional[str] = None
    subject: Optional[str] = None
    user_id:  Optional[int] = None
    aggregation_field: AggregationFieldRequest
    rule_id: int
    status: Optional[str] = None
    priority: Optional[str] = None

class UpdateCaseRequest(CamelModel):
    user_id: Optional[int] = None
    case_name: Optional[str] = None
    subject: Optional[str] = None
    priority: Optional[CasePriority] = None
    status: Optional[CaseStatus] = None

class FilterCaseRequest(CamelModel):
    search: Optional[str] = None
    status: Optional[CaseStatus] = None


