from enum import Enum

class CaseStatus(str, Enum):
    OPEN = "Open"
    IN_REVIEW = "In Review"
    CLOSED = "Closed"
    ESCALATED = "Escalated"


class CasePriority(str, Enum):
    HIGH = "High"
    CRITICAL = "Critical"
    MEDIUM = "Medium"
    LOW = "Low"