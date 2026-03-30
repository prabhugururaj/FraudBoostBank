from starlette.middleware.cors import CORSMiddleware
from fastapi import FastAPI, APIRouter, HTTPException, Request, Header
from pydantic import BaseModel
from datetime import datetime
import time
from fastapi import FastAPI, UploadFile, File
import pandas as pd
import json
from datetime import date
from typing import Annotated, TypedDict, List, Optional, Literal
from pydantic import BaseModel, field_validator, model_validator
from typing import Optional
from uuid import uuid4


from src.agent import graph
from src.summarize_case_agent import graph as summary_graph


class TransactionRequest(BaseModel):
    trans_date_trans_time: datetime
    cc_num: str
    merchant: str
    category: str
    amt: float
    first: str
    last: str
    gender: str
    street: str
    city: str
    state: str
    zip: int
    lat: float
    long: float
    city_pop: int
    job: str
    dob: date
    trans_num: str
    unix_time: int
    merch_lat: float
    merch_long: float
    merch_zipcode: float
    

class AIAgentRequest(BaseModel):
    transaction: TransactionRequest
    ml_score: Optional[float] = None
    ml_explain: Optional[dict] = None

    @model_validator(mode='after')
    def check_ml_score_and_explain(self):
        if (self.ml_score is None) != (self.ml_explain is None):
            raise ValueError("Both 'ml_score' and 'ml_explain' must be either both None or both not None.")
        return self


class AIAgentResult(BaseModel):
    risk_level: Literal["low risk", "medium risk", "high risk"] 
    action: Literal["accept", "review", "reject"]
    reasoning: List[str]
    summary: dict


class AIAgentResponse(BaseModel):
    result: AIAgentResult = None
    datetime: datetime
    processing_time: float
    error_message: str


class MLResult(BaseModel):
    model_name: str
    fraud_score: float
    shap_explanation: List[dict]


class CaseSummarizationRequest(BaseModel):
    transaction: TransactionRequest
    rules: dict
    ml_result: Optional[List[MLResult]] = None
    ai_agent_result: Optional[dict] = None


class CaseSummarizationResponse(BaseModel):
    summarization: list[str]
    datetime: datetime
    processing_time: float
    error_message: str


class RulesRequest(BaseModel):
    rules: List[str]


RULE_STORE = "rule.json"

app = FastAPI(
    title="AI Agent", 
    description="", 
    version="1.0", 
    docs_url="/docs"
)

app.add_middleware(
    CORSMiddleware, 
    allow_origins=["*"], 
    allow_credentials=True, 
    allow_methods=["*"], 
    allow_headers=["*"]
)
router = APIRouter(prefix="", tags=["Fraud detection"])


@router.post("/api/v1/ai/agents", response_model=AIAgentResponse)
async def detect_fraud_by_ai_agent(ai_req: AIAgentRequest):
    print("================ Fraud detection")

    stransaction = ai_req.transaction
    ml_score = ai_req.ml_score
    ml_explain = ai_req.ml_explain

    print(stransaction.dict())
    
    start = time.time()
    state_input = {"transaction": stransaction.dict()}

    state = graph.invoke(state_input)
    # try:
    #     state = graph.invoke(state_input)
    # except Exception as e:
    #     end = time.time()
    #     return AIAgentResponse (
    #         datetime= datetime.now().isoformat(),
    #         processing_time = 1000*(end-start),
    #         error_message = f"{e}"
    #     )

    print(state["result"])

    end = time.time()
    return AIAgentResponse (
            result= state["result"],
            datetime= datetime.now().isoformat(),
            processing_time = 1000*(end-start),
            error_message = "success"
        )


@router.post("/api/v1/ai/case_summarization", response_model=CaseSummarizationResponse)
async def summarize_case(ai_req: CaseSummarizationRequest):
    start = time.time()
    transaction = ai_req.transaction
    rules = ai_req.rules
    ml_result = ai_req.ml_result
    ai_agent_result = ai_req.ai_agent_result
    state_input = {
        "transaction": transaction,
        "rules": rules,
        "ml": ml_result,
        "ai_agent": ai_agent_result
    }
    state = summary_graph.invoke(state_input)
    result = state["result"]
    end = time.time()
    print(result)

    return CaseSummarizationResponse(
        summarization = result["ai_summary"],
        datetime = datetime.now().isoformat(),
        processing_time= 1000*(end-start),
        error_message = "success"
    )


custom_rule_router = APIRouter(prefix="", tags=["Custom Rule"])

@custom_rule_router.get("/api/v1/ai/rules")
async def get_list_custom_rules():
    start = time.time()
    with open(RULE_STORE, "r", encoding="utf-8") as file:
        data = json.load(file)
    end = time.time()

    return_data = {
        "datetime" : datetime.now().isoformat(),
        "error_message" : "success",
        "processing_time" : 1000*(end-start),
        "rules": data.get("rules", [])
    }
    return return_data

@custom_rule_router.post("/api/v1/ai/rules")
async def add_rules(request: RulesRequest):

    req_rules = request.rules
    add_rules = []
    for rule in req_rules:
        add_rules.append(
            {
                "id": str(uuid4()),
                "rule": rule
            }
        )
    start = time.time()
    with open(RULE_STORE, "r", encoding="utf-8") as file:
        data = json.load(file)
    
    current_rules = data.get("rules", [])
    if len(current_rules) != 0:
        data["rules"].extend(add_rules)
    else:
        data["rules"] = add_rules

    with open(RULE_STORE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

    end = time.time()

    return_data = {
        "datetime" : datetime.now().isoformat(),
        "error_message" : "success",
        "processing_time" : 1000*(end-start),
        "rules": add_rules
    }
    return return_data

@custom_rule_router.delete("/api/v1/ai/rules/{id}")
async def delete_rule(id: str):
    start = time.time()
    with open(RULE_STORE, "r", encoding="utf-8") as file:
        data = json.load(file)
    rules = data.get("rules", [])
    remain_rules = []
    deleted_rule = None
    for rule in rules:
        if rule["id"] != id:
            remain_rules.append(rule)
        else:
            deleted_rule = rule["rule"]
    dump_data = {"rules": remain_rules}
    with open(RULE_STORE, "w", encoding="utf-8") as f:
        json.dump(dump_data, f, ensure_ascii=False, indent=4)
    end = time.time()
    return_data = {
        "datetime" : datetime.now().isoformat(),
        "error_message" : "success",
        "processing_time" : 1000*(end-start),
        "rule": deleted_rule
    }
    return return_data

app.include_router(router) 
app.include_router(custom_rule_router)