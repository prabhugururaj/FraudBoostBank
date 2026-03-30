from src.common.dtos.camel_request_response import CamelModel

class ExternalAPIResponse(CamelModel):
    id: int
    api_name: str
    api_doc_url: str

    class Config:
        orm_mode = True