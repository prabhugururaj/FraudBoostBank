from enum import Enum


class RoleEnum(str, Enum):
    ADMIN: str = "Admin"
    USER: str = "User"
