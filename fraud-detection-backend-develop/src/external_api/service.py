


from fastapi import Depends
from src.external_api.dto.request import CreateExternalAPIRequest
from src.external_api.repository import ExternalAPIRepository, get_external_api_repository


class ExternalAPIService:
    def __init__(self,external_api_repository: ExternalAPIRepository):
        self.external_api_repository = external_api_repository

    async def create(self, payload: CreateExternalAPIRequest):
        return await self.external_api_repository.create(payload)



def get_external_api_service(
    external_api_repository: ExternalAPIRepository = Depends(get_external_api_repository)
) -> ExternalAPIService:
    return ExternalAPIService(external_api_repository)