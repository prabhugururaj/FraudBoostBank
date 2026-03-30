from enum import Enum

class TransactionStatus(str, Enum):
    CONFIRMED = "Confirmed"
    CONFIRMING = "Confirming"
    REVIEW = "Review"


class FraudLevel(str, Enum):
    HIGH_RISK = "high risk"
    LOW_RISK = "low risk"
    MEDIUM_RISK = "medium risk"


