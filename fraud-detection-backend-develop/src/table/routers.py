
from fastapi import APIRouter, Depends

from src.table.dtos.response import TableResponse
from .service import TableService, get_table_service
from starlette import status
from src.auth.auth import get_current_user
from src.user.dtos.responses.user_response import UserResponse

table_router = APIRouter(prefix="/tables", tags=["Table Management"])


@table_router.get("", status_code=status.HTTP_200_OK)
async def get_table_name(
    table_service: TableService =  Depends(get_table_service),
    current_user: UserResponse = Depends(get_current_user),
) ->  list[TableResponse]:
    tables = await table_service.get_table_name()

    return [TableResponse(name=table) for table in tables]

@table_router.get("/{table_name}/columns", status_code=status.HTTP_200_OK)
async def get_table_columns(
    table_name: str,
    current_user: UserResponse = Depends(get_current_user),
    table_service: TableService =  Depends(get_table_service)
):
    return await table_service.get_table_cols(table_name)


