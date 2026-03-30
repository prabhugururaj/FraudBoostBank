
from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from src.custom_model.dto.request import CreateCustomModelRequest
from src.custom_model.models import CustomModel

class ModelRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def create_custom_model(self, payload: CreateCustomModelRequest):
        data = payload.model_dump()
        data["model_url"] = str(data["model_url"])
        custom_model = CustomModel(**data)
        return await self._insert_one(custom_model)
    
    async def get_list_models(self):
        query = select(CustomModel).order_by(CustomModel.created_at.desc())
        return await self._get_all(query)
    
    async def get_model_by_id(self, model_id: int):
        query = select(CustomModel).where(CustomModel.id == model_id)
        return await self._get_one(query)


async def get_model_repository(
    db: AsyncSession = Depends(get_db),
) -> ModelRepository:
    return ModelRepository(db)
