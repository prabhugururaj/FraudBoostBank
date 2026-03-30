from datetime import datetime
from src.common.dtos.camel_request_response import CamelModel
from src.rule.dtos.request import CreateRuleRequest


class CheckRuleResponse(CamelModel):
    is_rule: bool
    
class RuleResponse(CreateRuleRequest):
    id: int
    created_at: datetime
    updated_at: datetime