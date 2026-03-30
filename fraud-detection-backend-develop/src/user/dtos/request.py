from typing import Optional
from src.common.dtos.camel_request_response import CamelModel


class FilterUsersRequest(CamelModel):
    search: Optional[str]= None