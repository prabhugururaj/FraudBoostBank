from enum import Enum

from fastapi import Depends
from src.common.exceptions.validation_exception import BadRequestException
from src.custom_model.repository import ModelRepository, get_model_repository
from src.custom_model.service import ModelService
from src.packages.agent.client import FraudDetectorAgent
from src.packages.llm.openai_model import OpenAIModel
from src.packages.ml.client import FraudDetectorML
from src.packages.third_party.client import ThirdPartyClient
from src.transaction.enum import FraudLevel

class OperatorsEnum(str, Enum):
    EQUAL: str = 'EQUAL'
    MORE: str = 'MORE'
    LESS: str = 'LESS'
    MORE_AND_EQUAL: str = 'MORE_AND_EQUAL'
    LESS_AND_EQUAL: str = 'LESS_AND_EQUAL'
    NOT_EQUAL: str = 'NOT_EQUAL'
    LIKE: str = 'LIKE'
    ILIKE: str = 'ILIKE'
    AND: str = 'AND'
    OR: str = 'OR'
    IN: str = 'IN'
    NOT_IN: str = 'NOT_IN'
    IS: str = 'IS'
    
class ConditionTypeEnum(str, Enum):
       COLUMN: str = 'column'
       MODELS: str = 'models'
       AI_AGENT: str = 'AI'
       THIRD_PARTY: str = 'third party'
    

class DetectFraud:
    
    def __init__(self, model_repository: ModelRepository):
        self.ml_results = []
        self.agent_results = []
        self.ml_risk_scores = []
        self.steps = []
        self.step_counter = 0
        self.agent = FraudDetectorAgent()
        self.ml = FraudDetectorML()
        self.third_party_client = ThirdPartyClient()
        self.openai_model = OpenAIModel()
        self.model_repository = model_repository
        
    async def check_satisfy_condition(
        self,
        condition: dict, 
        transaction: dict,
        is_use_ml_score: bool = True
    ) -> bool:
        
        op_map = {
            OperatorsEnum.EQUAL: lambda a, b: a == b,
            OperatorsEnum.MORE: lambda a, b: a > b,
            OperatorsEnum.LESS: lambda a, b: a < b,
            OperatorsEnum.MORE_AND_EQUAL: lambda a, b: a >= b,
            OperatorsEnum.LESS_AND_EQUAL: lambda a, b: a <= b,
            OperatorsEnum.NOT_EQUAL: lambda a, b: a != b,
            OperatorsEnum.IN: lambda a, b: a in b,
            OperatorsEnum.NOT_IN: lambda a, b: a not in b,
            OperatorsEnum.LIKE: lambda a, b: b in a if isinstance(a, str) else False,
            OperatorsEnum.ILIKE: lambda a, b: b.lower() in a.lower() if isinstance(a, str) and isinstance(b, str) else False,
            OperatorsEnum.IS: lambda a, b: a is b if isinstance(a, bool) else False,
        }

        if OperatorsEnum.AND in condition:
            combined_results = []
            children = []
            
            for sub_cond in condition[OperatorsEnum.AND]:
                sub_result = await self.check_satisfy_condition(sub_cond, transaction, is_use_ml_score)
                combined_results.append(sub_result)
                children.append(sub_cond.get("step", {}))
            result = all(combined_results)
            step = self._make_step({"group": OperatorsEnum.AND, "result": result, "children": children})
            condition["step"] = step
            return result

        elif OperatorsEnum.OR in condition:
            combined_results = []
            children = []
            
            for sub_cond in condition[OperatorsEnum.OR]:
                sub_result = await self.check_satisfy_condition(sub_cond, transaction, is_use_ml_score)
                combined_results.append(sub_result)
                children.append(sub_cond.get("step", {}))

            result = any(combined_results)
            step = self._make_step({"group": OperatorsEnum.OR, "result": result, "children": children})
            condition["step"] = step
            return result  
              
        else:
            try:
                field = condition["field"]
                type = condition["type"]
                operator = condition["operator"]
                value = condition["value"]
                model_id = condition.get("model_id", None)
                
            except Exception:
                raise BadRequestException('Rule is incorrect!')
            
            if operator == OperatorsEnum.IS:
                value = self._convert_bool(value)
                
            if isinstance(value, bool):
                if operator not in [OperatorsEnum.IS, OperatorsEnum.EQUAL]:
                    raise BadRequestException('Rule is incorrect!')
                

            # default values for logging
            field_value = None
            result = False
            ml_risk_score = None
            agent_reason = None

            try:
                match type:
                    case ConditionTypeEnum.COLUMN:
                        field_value = transaction.get(field)
                        op_func = op_map[operator]
                        if field_value is None:
                            result = False
                        else:
                            result = op_func(field_value, value)
                    
                    case ConditionTypeEnum.THIRD_PARTY:
                        data = self.third_party_client.get_data()
                        field_value = data.get(field)
                        op_func = op_map[operator]
                        if field_value is None:
                            result = False
                        else:
                            result = op_func(field_value, value)
                
                    case ConditionTypeEnum.MODELS:
                        field_value = field     # model_name
                        op_func = op_map[operator]
                        threshold = float(value)
                        if operator not in [OperatorsEnum.EQUAL, OperatorsEnum.MORE, OperatorsEnum.LESS, OperatorsEnum.MORE_AND_EQUAL, OperatorsEnum.LESS_AND_EQUAL]:
                            raise BadRequestException("ML: Wrong format!")
                        
                        if not model_id:
                            raise BadRequestException("ML: No model provided!")
                        
                        model_url = (await self.model_repository.get_model_by_id(model_id)).model_url
                        ml_result = await self.ml.ml_detect(model_url, transaction)

                        if ml_result and ml_result["label"] and ml_result["label"]["not_fraud"] and ml_result["label"]["fraud"]:
                            ml_risk_score = ml_result["label"]["fraud"]
                            self.ml_risk_scores.append(ml_risk_score)
                            self.ml_results.append(ml_result)
                            result = op_func(ml_risk_score, threshold)
                
                    case ConditionTypeEnum.AI_AGENT:
                        ml_score: float = None
                        ml_explain: dict = None
                        if not condition["operator"] or condition["operator"] not in [OperatorsEnum.IS, OperatorsEnum.EQUAL]:
                            raise BadRequestException('Rule is incorrect!')
                        if is_use_ml_score and len(self.ml_results) > 0:
                            ml_result = self.ml_results[0]
                            ml_score = ml_result['label']['fraud']
                            ml_explain = ml_result['shap_explanation']
                        
                        agent_result = await self.agent.agent_detect(transaction, ml_score, ml_explain)

                        if agent_result and agent_result["result"] and agent_result["result"]["risk_level"]:
                            self.agent_results.append(agent_result)
                            risk_level = agent_result["result"]["risk_level"]
                            agent_reason =  agent_result["result"]["reasoning"]
                            result = (risk_level in [FraudLevel.HIGH_RISK, FraudLevel.MEDIUM_RISK]) is value
                        
                    case _:
                        raise BadRequestException('Type invalid!')
                    
                step = self._make_step({
                    "type": type,
                    "field": field,
                    "operator": operator,
                    "expected": value,
                    "actual": field_value,
                    "result": result,
                    "model_id": model_id,
                    "ml_risk_score": ml_risk_score,
                    "agent_reason": agent_reason
                })

                condition["step"] = step
                return result
                    
            except Exception as e:
                print(e)
                raise BadRequestException(str(e))
            
    def clear(self):
        self.ml_results = []
        self.agent_results = []
        self.ml_risk_scores = []
        self.steps = []
        self.step_counter = 0

    def _make_step(self, data: dict) -> dict:
        self.step_counter += 1
        data["step_number"] = f"Step {self.step_counter}"
        self.steps.append(data)
        return data

    async def summarize_steps(self):        
        for step in self.steps:
            if "children" in step:
                step["reason"] = await self.openai_model.group_explanation(step)
            else:
                step["reason"] = await self.openai_model.complete(step)

        return self.steps    

    @staticmethod        
    def _convert_bool(value):
        try:
            if isinstance(value, str):
                val_lower = value.strip().lower()
                if val_lower == "true":
                    return True
                elif val_lower == "false":
                    return False
                return True
            if isinstance(value, bool):
                return value
            
            raise BadRequestException('Rule is incorrect!')
        except Exception as e:
            raise BadRequestException(str(e))