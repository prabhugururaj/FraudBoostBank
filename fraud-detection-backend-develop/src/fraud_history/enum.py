from enum import Enum


class FraudDetectBy(str, Enum):
    RULE: str = "Rule"
    USER: str = "User"