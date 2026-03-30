from fastapi import Depends

from src.custom_model.dto.request import CreateCustomModelRequest
from src.custom_model.dto.response import CustomModelResponse, CustomModelURL
from src.custom_model.repository import ModelRepository, get_model_repository


class ModelService:
    def __init__(self, model_repository: ModelRepository):
        self.model_repository = model_repository

    async def create(self, payload: CreateCustomModelRequest):
        return await self.model_repository.create_custom_model(payload)
    

    async def get_rules(self):
        return await self.model_repository.get_list_models()
    
    async def get_model_by_id(self, id : int) -> CustomModelURL:
        return await self.model_repository.get_model_by_id(id)
    

async def get_model_service(
    model_repository: ModelRepository = Depends(get_model_repository)
)-> ModelService:
    return ModelService(model_repository)