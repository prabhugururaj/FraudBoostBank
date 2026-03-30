from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import inspect
from src.common.base_repository import BaseRepository
from src.common.database.session import get_db

class TableRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def get_table_names(self) -> list[str]:
        conn = await self.db.connection()
        def sync_get_table_names(sync_conn):
            inspector = inspect(sync_conn)
            return inspector.get_table_names()

        return await conn.run_sync(sync_get_table_names) 
    
    async def get_table_columns(self, table_name: str) -> list[dict]:
        conn = await self.db.connection()
        def sync_get_columns_table(sync_conn):
            inspector = inspect(sync_conn)
            columns = inspector.get_columns(table_name)
            return [
                {"name": col["name"], "type": str(col["type"])}
                for col in columns
            ]
        return await conn.run_sync(sync_get_columns_table)

async def get_table_repository(
    db: AsyncSession = Depends(get_db),
) -> TableRepository:
    return TableRepository(db)