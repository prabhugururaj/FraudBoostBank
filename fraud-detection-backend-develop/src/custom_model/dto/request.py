from typing import Optional
from pydantic import HttpUrl
from src.common.dtos.camel_request_response import CamelModel


class CreateCustomModelRequest(CamelModel):
    model_name: str
    model_url: HttpUrl
    auth_token: Optional[str] = None
