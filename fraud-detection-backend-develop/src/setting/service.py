from fastapi import Depends
from src.common.exceptions.validation_exception import BadRequestException, NotFoundException
from src.packages.ml.client import FraudDetectorML
from src.setting.dtos.request import CreateSettingRequest
from src.setting.repository import SettingRepository, get_setting_repository


class SettingService:
    def __init__(
        self, 
        setting_repository: SettingRepository
    ):
        self.setting_repository = setting_repository
        self.ml = FraudDetectorML()

    async def get_current_setting(self):
        setting = await self.setting_repository.get_current()
        if not setting:
            raise NotFoundException("Setting not found")
        return setting
    
    async def create(self, payload: CreateSettingRequest):
        try:
            model_info = await self.ml.get_ml_model_info(model_name=payload.model_name)
            if not model_info or not model_info[0] or not model_info[0]["is_active"]:
                raise BadRequestException("Model must be actived!")
            
            return await self.setting_repository.insert_one(model_name=payload.model_name)
        except Exception as e:
            raise e

async def get_setting_service(
    setting_repository: SettingRepository = Depends(get_setting_repository),
) -> SettingService:
    return SettingService(setting_repository)