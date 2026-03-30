from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, Select, func
from sqlalchemy.orm import selectinload

from src.common.base_repository import BaseRepository
from src.common.database.session import get_db
from src.fraud_history.enum import FraudDetectBy
from src.fraud_history.models import FraudHistory


class FraudHistoryRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db
        
    async def get_by_transaction_id(self, transaction_id: int) -> FraudHistory:
        query: Select = (
            select(FraudHistory)
                .options(selectinload(FraudHistory.rule))
                .where(FraudHistory.transaction_id == transaction_id)
        )
        return await self._get_one(query)
    
    async def insert_one(
        self, 
        transaction_id: int, 
        fraud_detect_by: FraudDetectBy,
        reason: str = None,
        risk_score: float = None,
        rule_id: int = None,
        reason_by_steps: list[dict]  = None
    ):
        fraud_history: FraudHistory = FraudHistory(
            transaction_id=transaction_id,
            fraud_detect_by=fraud_detect_by,
            reason=reason,
            risk_score=risk_score,
            rule_id=rule_id,
            reason_by_steps=reason_by_steps
        )

        await self._insert_one(fraud_history, should_commit=False)

async def get_fraud_history_repository(
    db: AsyncSession = Depends(get_db),
) -> FraudHistoryRepository:
    return FraudHistoryRepository(db)
