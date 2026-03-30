from enum import Enum


class TokenType(Enum):
    FORGOT_PASSWORD: str = "FORGOT_PASSWORD"


class OrderType(str, Enum):
    asc = "asc"
    desc = "desc"


