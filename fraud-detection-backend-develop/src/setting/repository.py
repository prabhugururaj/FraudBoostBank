from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from src.setting.models import Setting


class SettingRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def get_current(self):
        query = select(Setting).order_by(Setting.created_at.desc()).limit(1)
        
        return await self._get_one(query)
    
    async def insert_one(self, model_name: str):
        setting: Setting = Setting(model_name=model_name)

        await self._insert_one(setting)

async def get_setting_repository(
    db: AsyncSession = Depends(get_db),
) -> SettingRepository:
    return SettingRepository(db)
