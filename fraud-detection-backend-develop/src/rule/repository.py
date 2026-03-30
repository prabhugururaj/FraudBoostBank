from fastapi import Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi_pagination.ext.sqlalchemy import paginate

from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from src.rule.dtos.request import CreateRuleRequest, UpdateRuleRequest
from src.rule.models import Rule


class RuleRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def get_all_rules_paginate(self):
        query = select(Rule).where(Rule.deleted_at.is_(None)).order_by(Rule.created_at.desc())
        return await paginate(self.db, query)
    
    async def get_list_all_rules(self):
        query = select(Rule).where(Rule.deleted_at.is_(None)).order_by(Rule.created_at.desc())
        return await self._get_all(query)
    
    async def get_by_id(self, id: int):
        query = select(Rule).where(Rule.id == id)
        return await self._get_one(query)
    
    async def insert_one(self, payload: CreateRuleRequest):
        rule: Rule = Rule(**payload.model_dump())

        return await self._insert_one(rule, should_commit=False)
        
    async def update_one(self, rule: Rule, payload: UpdateRuleRequest):
        update_data = payload.model_dump()
        
        for key, value in update_data.items():
            setattr(rule, key, value)
        
        return await self._update_one(rule)

async def get_rule_repository(
    db: AsyncSession = Depends(get_db),
) -> RuleRepository:
    return RuleRepository(db)
