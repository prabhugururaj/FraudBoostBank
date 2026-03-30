from datetime import datetime, timedelta
from typing import Any
from fastapi import Depends
from sqlalchemy import case, extract, select, or_, Select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi_pagination.ext.sqlalchemy import paginate
from src.case.models import Case
from src.common.base_repository import BaseRepository
from src.common.constants import NOW
from src.common.database.session import get_db
from src.common.exceptions.validation_exception import BadRequestException
from src.fraud_history.models import FraudHistory
from src.rule.models import Rule
from src.transaction.dtos.request import TransactionRequest
from src.transaction.enum import FraudLevel
from src.transaction.models import Transaction
from src.transaction.utils import cast_value

class TransactionRepository(BaseRepository):
    def __init__(self, db: AsyncSession = Depends(get_db)):
        self.db = db

    async def get_all(
        self, 
        keyword: str = None, 
        fraud_level: bool = None, 
        cc_num: str = None, 
        transaction_before_date: datetime = None):
        query = select(Transaction).order_by(Transaction.created_at.desc())
        
        if keyword:
            query = query.where(or_(Transaction.first.ilike(f'%{keyword}%'), Transaction.last.ilike(f'%{keyword}%')))
        
        if fraud_level:
            query = query.where(Transaction.fraud_level == fraud_level)
            
        if cc_num:
            query = query.where(Transaction.cc_num == cc_num)
            
        if transaction_before_date:
            query = query.where(Transaction.trans_date_trans_time < transaction_before_date)
        
        return await paginate(self.db, query.order_by(Transaction.id.desc()))
    
    async def count_fraud_transaction_monthly(self, year: int, month: int):
        query = (
            select(func.count())
            .select_from(Transaction)
            .where(
                or_(Transaction.fraud_level == FraudLevel.HIGH_RISK, Transaction.fraud_level == FraudLevel.MEDIUM_RISK),
                extract('year', Transaction.created_at) == year,
                extract('month', Transaction.created_at) == month
            )
        )
        return await self._execute_scalar(query)
    
    async def get_last(self):
        query = select(Transaction).order_by(Transaction.created_at.desc()).limit(1)
        
        return await self._get_one(query) 
    
    async def filter_one(self, id: int, filter_expr: Any):
        query = select(Transaction).filter(filter_expr).where(Transaction.id == id)
        
        return await self._get_one(query)


    async def get_by_id(self, id: int) -> Transaction:
        query: Select = select(Transaction).where(Transaction.id == id)
        return await self._get_one(query)


    async def create_transaction(self, payload: TransactionRequest):
        try:
            transaction: Transaction = Transaction(
                **payload.model_dump()
            )
            return await self._insert_one(transaction, should_commit=False)
        except IntegrityError as e:
            await self.db.rollback()
            if "transaction_trans_num_key" in e.orig.args[0]:
                raise BadRequestException("Transaction num key is exists")
            raise BadRequestException(str(e))
        except Exception as e:
            await self.db.rollback()
            raise e    

    async def update_transaction(self, transaction: Transaction, payload: TransactionRequest):
        update_data = payload.model_dump()

        for key, value in update_data.items():
            setattr(transaction, key, value)
        
        return await self._update_one(transaction)
    
    async def get_transaction_by_case(self, case: Case):

        field_name = case.aggregation_field.get("field")
        value = case.aggregation_field.get("value")

        # If the field doesn't exist on Transaction model (e.g. merchant onboarding cases), return empty
        if not hasattr(Transaction, field_name):
            return []

        value = cast_value(Transaction, field_name, value)

        query = (
            select(Transaction)
            .join(FraudHistory, FraudHistory.transaction_id == Transaction.id)
            .join(Rule, FraudHistory.rule_id == Rule.id)
            .join(Case, Case.rule_id == Rule.id)
            .where(
                Case.id == case.id,
                getattr(Transaction, field_name) == value
            )
            .order_by(Transaction.created_at.desc())
        )
        return await self._get_all(query)
    
    async def get_potential_fraud_value(self, year: int, month: int):
        
        query = (
            select(func.sum(Transaction.amt))
            .where(
                or_(Transaction.fraud_level == FraudLevel.HIGH_RISK, Transaction.fraud_level == FraudLevel.MEDIUM_RISK),
                extract('year', Transaction.created_at) == year,
                extract('month', Transaction.created_at) == month
            )
        )

        return await self._execute_scalar(query)
    
    async def get_monthly_fraud_transactions_datachart(self) -> Any:
        month_col = func.date_trunc('month', Transaction.created_at).label('month')

        base_query = (
                select(
                    month_col,
                    func.sum(
                        case((Transaction.fraud_level.in_([FraudLevel.HIGH_RISK, FraudLevel.MEDIUM_RISK]),1),else_=0)).label('fraud_count'),
                    func.sum(
                        case((Transaction.fraud_level == FraudLevel.LOW_RISK,1),else_=0)).label('non_fraud_count'),
                )
                .group_by(month_col)
                .order_by(month_col.desc())      
                .limit(7)
            ).subquery()

        query = (
                select(
                    base_query.c.month,
                    base_query.c.fraud_count,
                    base_query.c.non_fraud_count
                )
                .order_by(base_query.c.month)
            )

        return await self._get_all_raw(query)

async def get_transaction_repository(
    db: AsyncSession = Depends(get_db),
) -> TransactionRepository:
    return TransactionRepository(db)
