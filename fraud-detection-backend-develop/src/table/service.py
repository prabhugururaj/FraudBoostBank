from fastapi import Depends
from src.common.constants import SQL_TYPE_TO_JS_TYPE
from src.common.exceptions.validation_exception import NotFoundException
from src.table.constance import IGNORE_TABLES, IGNORE_TRANSACTION_COLUMNS
from .repository import TableRepository, get_table_repository

class TableService:

    def __init__(self, table_repository: TableRepository):
        self.table_repository = table_repository

    def _map_sql_to_python(self, sql_type_str: str) -> str:
                for sql_type, py_type in SQL_TYPE_TO_JS_TYPE.items():
                    if sql_type in sql_type_str.upper():
                        return py_type
                return "Any" 
    
    async def get_table_name(self):
        tables = await self.table_repository.get_table_names()
        return [table for table in tables if table not in IGNORE_TABLES]
    
    async def get_table_cols(self, table_name: str):
        try:
            if table_name in IGNORE_TABLES:
                raise NotFoundException(f"Table {table_name} not found")
            
            raw_columns = await self.table_repository.get_table_columns(table_name)
            
            if table_name == 'transaction':
                raw_columns = [col for col in raw_columns if col['name'] not in IGNORE_TRANSACTION_COLUMNS]
            
            parsed_columns = [
                {
                    "name": col["name"],
                    "type": self._map_sql_to_python(str(col["type"]))
                }
                for col in raw_columns
            ]

            return parsed_columns
        except Exception:
            raise NotFoundException(message=f"Table {table_name} not found")

async def get_table_service(
    table_repository: TableRepository = Depends(get_table_repository),
) -> TableService:
    return TableService(table_repository)