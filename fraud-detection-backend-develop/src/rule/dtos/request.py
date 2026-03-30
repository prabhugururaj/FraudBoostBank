from datetime import datetime
from typing import Optional, Text, Union
from datetime import datetime, date
from src.common.dtos.camel_request_response import CamelModel

class AggregationFieldRequest(CamelModel):
    field: str
    value: Union[str, int, float, bool, datetime, date]

class CreateRuleRequest(CamelModel):
    decision_function_name: str
    is_use_ml_score: bool
    rule_params: dict
    aggregation_field: Optional[AggregationFieldRequest] = None

class UpdateRuleRequest(CreateRuleRequest):
    pass

class CheckRuleRequest(CamelModel):
    rule_params: dict