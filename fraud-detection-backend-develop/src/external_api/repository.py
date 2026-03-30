

from fastapi import Depends
from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from sqlalchemy.ext.asyncio import AsyncSession

from src.external_api.dto.request import CreateExternalAPIRequest
from src.external_api.models import ExternalAPI

class ExternalAPIRepository(BaseRepository):
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, payload: CreateExternalAPIRequest):
        data = payload.model_dump()
        data["api_url"] = str(data["api_url"])
        data["api_doc_url"] = str(data["api_doc_url"])
        external_api = ExternalAPI(**data)
        return await self._insert_one(external_api)
        
async def get_external_api_repository(
    db: AsyncSession = Depends(get_db),
) -> ExternalAPIRepository:
    return ExternalAPIRepository(db)