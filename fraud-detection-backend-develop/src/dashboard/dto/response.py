from typing import Any, Optional
from src.common.dtos.camel_request_response import CamelModel


class DashboardInfoResponse(CamelModel):
    current_frauded_transactions: Optional[int]
    percent_change_frauded_transactions: float
    potential_fraud_value: Optional[float]
    current_open_cases: Optional[int]
    percent_change_open_cases: float
    fraud_value_precent_change: float
    monthly_fraud_datachart: Any
    acc_percent_change: float
    current_acc: float

