from datetime import datetime, timezone
from fastapi import Depends
from src.case.dtos.request import CaseRequest
from src.case.repository import CaseRepository, get_case_repository
from src.common.exceptions.validation_exception import NotFoundException
from src.custom_model.repository import ModelRepository, get_model_repository
from src.rule.dtos.request import CheckRuleRequest, CreateRuleRequest, UpdateRuleRequest
from src.rule.models import Rule
from src.rule.repository import RuleRepository, get_rule_repository
from src.rule.utils import DetectFraud
from src.transaction.models import Transaction
from src.transaction.repository import TransactionRepository, get_transaction_repository

class RuleService:
    def __init__(
        self, 
        rule_repository: RuleRepository, 
        transaction_repository: TransactionRepository,
        case_repository: CaseRepository,
        model_repository: ModelRepository
    ):
        self.rule_repository = rule_repository
        self.transaction_repository = transaction_repository
        self.case_repository = case_repository
        self.detect_fraud = DetectFraud(model_repository)

    async def get_rules(self):
        return await self.rule_repository.get_all_rules_paginate()
    
    async def get_rule(self, id: int):
        rule = await self.rule_repository.get_by_id(id)
        if not rule:
            raise NotFoundException("Rule not found")
        return rule
    
    async def create(self, payload: CreateRuleRequest):
        try:
            try:
                await self.check_rule(CheckRuleRequest(rule_params=payload.rule_params))
            except Exception as validation_err:
                import logging
                logging.getLogger(__name__).warning(f"Rule pre-validation skipped: {validation_err}")

            rule: Rule = await self.rule_repository.insert_one(payload)

            if payload.aggregation_field and payload.aggregation_field.field:
                
                case_request: CaseRequest = CaseRequest(
                    aggregation_field = payload.aggregation_field,
                    rule_id = rule.id
                )

                await self.case_repository.create_case(case_request)

            return rule
        
        except Exception as e:
            raise e

    async def update(self, id: int, payload: UpdateRuleRequest):
        try:
            await self.check_rule(CheckRuleRequest(rule_params=payload.rule_params))
            
            rule: Rule = await self.get_rule(id)

            # Delete case
            if rule.aggregation_field.get("field") and not payload.aggregation_field.field:

                case = await self.case_repository.get_case_by_rule_id(rule.id)

                await self.case_repository.delete_case(case.id)

            # Create case
            elif not rule.aggregation_field.get("field") and payload.aggregation_field.field:

                case_request: CaseRequest = CaseRequest(
                    aggregation_field = payload.aggregation_field,
                    rule_id = rule.id
                )

                await self.case_repository.create_case(case_request)
            
            #Update case
            elif rule.aggregation_field.get("field") and payload.aggregation_field.field:

                case = await self.case_repository.get_case_by_rule_id(rule.id)
                case.aggregation_field = payload.aggregation_field.model_dump()

                await self.case_repository.update_case(case)

            return await self.rule_repository.update_one(rule, payload)
        
        except Exception as e:
            raise e
    
    async def check_rule(self, payload: CheckRuleRequest):
        try:
            transaction: Transaction = await self.transaction_repository.get_last()
            if not transaction:
                return True  # Skip validation when no transactions exist
            return await self.detect_fraud.check_satisfy_condition(payload.rule_params, transaction.to_dict())
        except Exception as e:
            raise e
    
    async def delete(self, id: int):
        try:
            rule: Rule = await self.get_rule(id)
            
            rule.deleted_at = datetime.now(timezone.utc)

            await self.rule_repository._update_one(rule)
            
        except Exception as e:
            raise e


async def get_rule_service(
    rule_repository: RuleRepository = Depends(get_rule_repository),
    transaction_repository: TransactionRepository = Depends(get_transaction_repository),
    case_repository: CaseRepository = Depends(get_case_repository),
    model_repository: ModelRepository = Depends(get_model_repository)
) -> RuleService:
    return RuleService(rule_repository, transaction_repository, case_repository, model_repository)