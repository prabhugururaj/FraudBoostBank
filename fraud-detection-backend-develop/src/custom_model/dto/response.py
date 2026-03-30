from pydantic import HttpUrl
from datetime import datetime

from src.common.dtos.camel_request_response import CamelModel

class CustomModelResponse(CamelModel):
    id: int
    model_name: str
    class Config:
        orm_mode = True

class CustomModelURL(CustomModelResponse):
    model_url: str