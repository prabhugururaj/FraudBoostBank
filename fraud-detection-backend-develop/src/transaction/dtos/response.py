from datetime import date, datetime
from src.common.dtos.camel_request_response import CamelModel
from typing import TypedDict, Optional

from src.fraud_history.enum import FraudDetectBy
from src.fraud_history.models import FraudHistory
from src.rule.dtos.response import RuleResponse
from src.transaction.enum import FraudLevel
from src.transaction.models import Transaction


class TransactionResponse(CamelModel):
    id: int
    full_name: str
    gender: str
    address: str
    credit_card_number: str
    date_of_birth: date
    job: str
    lat: float 
    long: float
    merchant: str
    merch_lat: float
    merch_long: float
    category: str
    amount: float
    time: datetime
    status: Optional[str]
    fraud_level: Optional[FraudLevel]
    trans_num: str


class FraudHistoryResponse(CamelModel):
    fraud_detect_by: FraudDetectBy
    reason: Optional[str]
    reason_by_steps: Optional[list[dict]]
    risk_score: Optional[float]
    rule: Optional[RuleResponse]

class TransactionDetailResponse(TransactionResponse):
    fraud_history: Optional[FraudHistoryResponse]
    
    @classmethod
    def from_model(cls, transaction: Transaction, fraud_history: FraudHistory = None) -> "TransactionDetailResponse":
        
        return cls(
            id=transaction.id,
            full_name=transaction.full_name,
            gender=transaction.gender,
            address=transaction.address,
            credit_card_number=transaction.credit_card_number,
            date_of_birth=transaction.date_of_birth,
            job=transaction.job,
            lat=transaction.lat,
            long=transaction.long,
            merchant=transaction.merchant,
            merch_lat=transaction.merch_lat,
            merch_long=transaction.merch_long,
            category=transaction.category,
            amount=transaction.amount,
            time=transaction.time,
            trans_num=transaction.trans_num,
            status=transaction.status,
            fraud_level=transaction.fraud_level,
            fraud_history=fraud_history
        )    


class RuleCheckResult(TypedDict, total=False):
    fraud_level: FraudLevel
    is_use_ml_score: Optional[bool]
    rule_id: Optional[int]
    summarize_reason: Optional[str]
    ml_risk_score: Optional[float]
    reason_by_steps: Optional[list]
    
class TransactionAIResponse(CamelModel):
    trans_date_trans_time: datetime
    cc_num: str
    merchant: str
    category: str
    amt: float
    first: str
    last: str
    gender: str
    street: str
    city: str
    state: str
    zip: int
    lat: float
    long: float
    city_pop: int
    job: str
    dob: date
    trans_num: str
    unix_time: int
    merch_lat: float
    merch_long: float
    merch_zipcode: Optional[float]
    status: Optional[str]
    fraud_level: FraudLevel
