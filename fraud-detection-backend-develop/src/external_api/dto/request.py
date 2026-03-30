from pydantic import HttpUrl
from src.common.dtos.camel_request_response import CamelModel


class CreateExternalAPIRequest(CamelModel):
    api_name: str
    api_url: HttpUrl
    api_key: str
    api_doc_url: HttpUrl


