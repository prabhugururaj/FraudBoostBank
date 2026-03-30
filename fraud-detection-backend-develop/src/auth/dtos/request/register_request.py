from typing import Optional
from pydantic import EmailStr
from src.auth.enums import RoleEnum
from src.common.dtos.camel_request_response import CamelModel


class RegisterRequest(CamelModel):
    email: EmailStr
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[RoleEnum] = RoleEnum.USER
    password: str