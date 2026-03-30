from fastapi import Depends
from typing import Any
from src.custom_model.repository import ModelRepository, get_model_repository
from src.custom_model.service import ModelService, get_model_service
from src.fraud_history.enum import FraudDetectBy
from src.fraud_history.repository import FraudHistoryRepository, get_fraud_history_repository
from src.rule.utils import DetectFraud
from src.setting.repository import SettingRepository, get_setting_repository
from src.transaction.models import Transaction
from src.transaction.dtos.request import FilterTransactionRequest, TransactionRequest, FilterTransactionAIRequest
from src.common.exceptions.validation_exception import NotFoundException
from src.transaction.repository import TransactionRepository, get_transaction_repository
from src.rule.repository import RuleRepository, get_rule_repository
from src.common.settings import Settings
from src.common.constants import TRANSACTION_NOT_FOUND
from src.rule.models import Rule
from .dtos.response import RuleCheckResult
from src.packages.agent.client import FraudDetectorAgent
from .enum import FraudLevel, TransactionStatus

settings = Settings()

class TransactionService:
    def __init__(
            self, 
            transaction_repository: TransactionRepository,
            rule_repository: RuleRepository,
            setting_repository: SettingRepository,
            fraud_history_repository: FraudHistoryRepository,
            model_repository: ModelRepository
        ):
        self.transaction_repository = transaction_repository
        self.rule_repository = rule_repository
        self.setting_repository = setting_repository
        self.fraud_history_repository = fraud_history_repository
        self.agent = FraudDetectorAgent()
        self.detect_fraud = DetectFraud(model_repository)
    
    async def _check_all_rules_pass(self, rule_list: list[Rule], transaction: Transaction) -> RuleCheckResult:
        for rule in rule_list:
            rule_params = rule.rule_params
            is_use_ml_score = rule.is_use_ml_score
            
            fraud_level = await self.detect_fraud.check_satisfy_condition(rule_params, transaction.to_dict(), is_use_ml_score)

            if fraud_level:
                parsed_rule = rule.to_dict()
                agent_result = None
                ml_results = self.detect_fraud.ml_results
                reason_by_steps = await self.detect_fraud.summarize_steps()
                
                ml_risk_score = self.detect_fraud.ml_risk_scores[0] if len(self.detect_fraud.ml_risk_scores) > 0 else None 
                if len(self.detect_fraud.agent_results) > 0:
                    agent_result = self.detect_fraud.agent_results[0]

                parsed_ml_results = self._convert_ml_result(ml_results) 
        
                summarize_result = await self.agent.get_summarize(
                    transaction=transaction.to_dict(), 
                    rule_params=parsed_rule["rule_params"],
                    ml_results=parsed_ml_results,
                    ai_agent_result=agent_result
                )
                reason = "\n".join(summarize_result["summarization"])

                self.detect_fraud.clear()
                return RuleCheckResult(fraud_level=FraudLevel.HIGH_RISK, rule_id=rule.id, summarize_reason=reason, ml_risk_score=ml_risk_score, reason_by_steps=reason_by_steps)
            self.detect_fraud.clear()

        return RuleCheckResult(fraud_level=FraudLevel.LOW_RISK, is_use_ml_score=is_use_ml_score)
    
    def _convert_ml_result(self, ml_results: list[dict]):
        response = []
        for result in ml_results:
            response.append({
                "model_name": result["model_name"],
                "fraud_score": result["label"]["fraud"],
                "shap_explanation": result["shap_explanation"]["features"]
            })
    
        return response

    async def get_transactions(self, payload: FilterTransactionRequest):
        return await self.transaction_repository.get_all(keyword=payload.search, fraud_level=payload.fraud_level)
    
    async def get_transactions_for_ai(self, payload: FilterTransactionAIRequest):
        return await self.transaction_repository.get_all(cc_num=payload.cc_num, fraud_level=payload.fraud_level, transaction_before_date=payload.transaction_before_date)
    
    async def get_transaction_detail(self, transaction_id: int):
        transaction: Transaction = await self.get_transaction(transaction_id)
        if transaction.fraud_level in [FraudLevel.HIGH_RISK, FraudLevel.MEDIUM_RISK]:
            fraud_history = await self.fraud_history_repository.get_by_transaction_id(transaction_id)
            return transaction, fraud_history
        return transaction, None
    
    async def get_transaction(self, transaction_id: int):
        transaction: Transaction = await self.transaction_repository.get_by_id(transaction_id)
        if not transaction:
            raise NotFoundException(TRANSACTION_NOT_FOUND)
        return transaction
    
    async def create_transaction(self, payload: TransactionRequest):
        try:
            transaction = await self.transaction_repository.create_transaction(payload)
            return await self.fraud_detect(transaction)
        except Exception as e:
            raise e
        
    async def update_transaction_flag(self, transaction_id: int, payload: FraudLevel):
        transaction = await self.get_transaction(transaction_id)
        if transaction.fraud_level == FraudLevel.LOW_RISK and payload in [FraudLevel.HIGH_RISK, FraudLevel.MEDIUM_RISK]:
            await self.fraud_history_repository.insert_one(
                transaction_id=transaction.id,
                fraud_detect_by=FraudDetectBy.USER,
            )

        if transaction.fraud_level in [FraudLevel.HIGH_RISK, FraudLevel.MEDIUM_RISK] and payload == FraudLevel.LOW_RISK:
            fraud_history = await self.fraud_history_repository.get_by_transaction_id(transaction_id)
            await self.fraud_history_repository._delete_one(fraud_history)
            
        transaction.fraud_level = payload
        return await self.transaction_repository._update_one(transaction)
    
    async def update_status(self, transaction: Transaction, status: TransactionStatus, fraud_level: FraudLevel = FraudLevel.LOW_RISK) -> Transaction:
        transaction.status = status
        transaction.fraud_level = fraud_level
        return await self.transaction_repository._update_one(transaction)
    
    async def fraud_detect(self, transaction: Transaction) -> Any:
        rules_list: list[Rule]  = await self.rule_repository.get_list_all_rules()

        if not rules_list:
            return await self.update_status(transaction, status=TransactionStatus.CONFIRMED)

        await self.update_status(transaction, status=TransactionStatus.CONFIRMING)

        check_all_rules_result: RuleCheckResult = await self._check_all_rules_pass(rules_list, transaction)

        fraud_level = check_all_rules_result.get("fraud_level")

        if fraud_level == FraudLevel.HIGH_RISK:

            await self.fraud_history_repository.insert_one(
                transaction_id=transaction.id,
                reason=check_all_rules_result.get("summarize_reason"),
                rule_id=check_all_rules_result.get("rule_id"),
                risk_score=check_all_rules_result.get("ml_risk_score"),
                reason_by_steps=check_all_rules_result.get("reason_by_steps"),
                fraud_detect_by=FraudDetectBy.RULE
            )
            return await self.update_status(transaction, status=TransactionStatus.CONFIRMED, fraud_level = fraud_level)
        
        return await self.update_status(transaction, status=TransactionStatus.CONFIRMED)

async def get_transaction_service(
    transaction_repository: TransactionRepository = Depends(get_transaction_repository),
    rule_repository: RuleRepository = Depends(get_rule_repository),
    setting_repository: SettingRepository = Depends(get_setting_repository),
    fraud_history_repository: FraudHistoryRepository = Depends(get_fraud_history_repository),
    model_repository: ModelRepository = Depends(get_model_repository)
) -> TransactionService:
    return TransactionService(
        transaction_repository, 
        rule_repository, 
        setting_repository, 
        fraud_history_repository,
        model_repository
    )