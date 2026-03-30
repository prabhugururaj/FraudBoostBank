from pydantic import validator
from typing import Optional
from datetime import datetime, date, timezone
from src.common.dtos.camel_request_response import CamelModel
from src.transaction.enum import FraudLevel, TransactionStatus


class FilterTransactionRequest(CamelModel):
    search: Optional[str] = None
    fraud_level: Optional[FraudLevel] = None
    
class FilterTransactionAIRequest(CamelModel):
    cc_num: Optional[str] = None
    transaction_before_date: Optional[datetime] = None
    fraud_level: Optional[FraudLevel] = None

class TransactionRequest(CamelModel):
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
    merch_zipcode: float
    
    @validator("trans_date_trans_time", pre=True)
    def make_naive(cls, v: datetime) -> datetime:
        if isinstance(v, str):
            v = datetime.fromisoformat(v.replace("Z", "+00:00"))
        return v.replace(tzinfo=None)


class UpdateFraudLevelRequest(CamelModel):
    fraud_level: FraudLevel
