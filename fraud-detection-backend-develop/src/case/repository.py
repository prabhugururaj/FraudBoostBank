
from fastapi import Depends
from fastapi_pagination.ext.sqlalchemy import paginate
from sqlalchemy import extract, func, or_, select, Select, cast, String
from sqlalchemy.ext.asyncio import AsyncSession

from src.auth.enums import RoleEnum
from src.case.dtos.request import CaseRequest
from src.case.enums import CaseStatus
from src.case.models import Case
from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from src.user.dtos.responses.user_response import UserResponse

class CaseRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def create_case(self, payload: CaseRequest):
        case: Case = Case(**payload.model_dump())
        return await self._insert_one(case)
    
    async def get_list_cases(self, current_user: UserResponse, keyword: str = None, status: CaseStatus = None):
        query: Select = select(Case).order_by(Case.id.desc())

        if current_user.role == RoleEnum.USER:
            query = query.where(Case.user_id == current_user.id)

        if keyword:
            query = query.where(
                or_(
                    Case.case_name.ilike(f'%{keyword}%'),
                    cast(Case.id, String).ilike(f'%{keyword}%')
                )
            )

        if status:
            query = query.where(Case.status == status)

        return await paginate(self.db, query)
    
    async def count_open_cases_monthly(self, year: int, month: int) -> int:
        query = (
            select(func.count(Case.id))
            .select_from(Case)
            .where(
                extract('year', Case.created_at) == year,
                extract('month', Case.created_at) == month
            )
        )
        return await self._execute_scalar(query)
    
    async def get_case_by_id(self, case_id: int):
        query = select(Case).where(Case.id == case_id)
        return await self._get_one(query)
    
    async def get_case_by_rule_id(self, rule_id: int) -> Case:
        query = select(Case).where(Case.rule_id == rule_id)
        return await self._get_one(query)
    
    async def delete_case(self, case_id: int):
        case = await self.get_case_by_id(case_id)
        await self._delete_one(case)

    async def update_case(self, case: Case):            
        return await self._update_one(case)
    

async def get_case_repository(
    db: AsyncSession = Depends(get_db),
) -> CaseRepository:
    return CaseRepository(db)