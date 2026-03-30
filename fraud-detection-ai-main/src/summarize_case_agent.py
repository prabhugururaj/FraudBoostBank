import json
import logging
import os
import sys
from typing import Annotated, TypedDict, List, Optional, Literal
from typing_extensions import NotRequired

from langchain_core.messages import SystemMessage
from pydantic import BaseModel, Field
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END
from dotenv import load_dotenv
from datetime import datetime

from src import tools as tools
from src.config import GlobalConfig
import src.prompt as SYSTEM_PROMPT
load_dotenv()



# Configure the main logger
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)

# Adjust logging levels for specific libraries to reduce noise
logging.getLogger("openai").setLevel(logging.WARNING)
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


GPT = ChatOpenAI(model="gpt-4o", temperature=0) #temperature=0


class SummaryCaseResult(BaseModel):
    ai_summary: List[str]


class CaseSummarizationState(TypedDict):
    transaction: dict
    rules: List[dict]
    ml: dict
    ai_agent:dict
    result: dict


PROMPT = """
# ROLE
- You are a seasoned expert in analyzing credit transaction data, specializing in identifying and explaining fraudulent activities. You are capable of interpreting aggregated insights from various sources—including rule-based systems, machine learning models, and behavioral analytics—and translating them into clear, concise findings.

# GOALS
- Your main objective is to summarize why a transaction is suspected to be fraudulent, based on signals and outputs from other fraud detection modules.
- Your explanation should be human-readable and insightful, helping fraud reviewers quickly understand the suspicious patterns or anomalies behind each flagged transaction.
- Your summary should also highlight key indicators and context, reducing the time and effort required for case investigation and review.

#INPUT FOMART
1 **transaction**
- Information about the current transaction to be analyzed.
- Format: JSON object with fields:
```json
{
  "trans_date_trans_time": "string, transaction date-time in ISO format (YYYY-MM-DDTHH:MM:SS)",
  "cc_num": "string, credit card number (or hashed ID)",
  "merchant": "string, merchant name",
  "category": "string, type of service or product",
  "amt": "number, transaction amount",
  "first": "string, cardholder's first name",
  "last": "string, cardholder's last name",
  "gender": "string, gender (M/F)",
  "street": "string, street address",
  "city": "string, city",
  "state": "string, state or province",
  "zip": "string, postal code",
  "lat": "number, latitude of cardholder's address",
  "long": "number, longitude of cardholder's address",
  "city_pop": "number, population of the cardholder's city",
  "job": "string, cardholder's occupation",
  "dob": "string, date of birth (YYYY-MM-DDTHH:MM:SS)",
  "trans_num": "string, transaction identifier",
  "unix_time": "number, UNIX timestamp of the transaction",
  "merch_lat": "number, merchant latitude",
  "merch_long": "number, merchant longitude",
  "merch_zipcode": "string, merchant postal code"
}
```
2 **Rules**
- Information about the ruls.
- Format: JSON object with fields:
{
    "AND": [
        {
            "field": "catboost",
            "operator": "MORE",
            "value": "0.6",
            "type": "models"
        },
        {
            "field": "city",
            "operator": "EQUAL",
            "value": "Texas",
            "type": "column"
        },
        {
            "field": "AI_agent",
            "operator": "IS",
            "value": "true",
            "type": "AI"
        }
    ]
}

**type**: There are 3 types: models, column, AI
**models**: Rule is applied based on the result returned by the model
- field: model name used
- operator: Comparison operator with threshold
- value: threshold to determine whether it is fraud or not

**AI**: Rule is applied based on the result returned by the AI Agent
- field: AI agent used
- operator: Whether it is used or not ("IS")

**column**: Rule is applied based on transaction information
- field: transaction field used
- operator: Comparison operator with "value"
- value: Value to be compared with the field in the transaction

3 **Machine Learning Model**
- Only used when type="models"
- Returns model information: score, explanation of features that influence the result
- Format: List of JSON

4 **AI Agent Analysis**
- Only used when type="AI"
- Returns analysis information from the AI Agent

#OUTPUT FORMAT
- Format: JSON
- A list of analyses, explaining why the transaction is fraudulent
- Only provide explanations for the conditions that lead to the transaction being fraudulent
- When analyzing rules with type "models", pay attention to the "shap_explanation" section. This section assigns weights to the features that influence the result—the higher the weight, the greater the impact. Use this information to summarize why the model made its decision
- Indicate which group the analysis belongs to, for example: "Rule-based: xxxx", "Machine Learning Model: xxxx", "AI Agent: xxxx"
- If the model has type="models", a full explanation of the SHAP values is required
- **NOTE**: Only explain the rules and conditions that contribute to the result being classified as fraud

```json
{
    "ai_summary": [ "reason", "reason"]
}
```

#HERE IS INPUT


"""


def sumarize_case(state: CaseSummarizationState)->CaseSummarizationState:
    messages = []
    structured_llm = GPT.with_structured_output(SummaryCaseResult)
    transaction = state["transaction"]
    rules = state["rules"]
    machine_learning_result = state["ml"]
    ai_agent_result = state["ai_agent"]

    DATA = f"""
    1. transaction: {transaction} \n
    2. rules: {rules} \n
    3. Machine Learning Model: {machine_learning_result} \n
    4. AI Agent Analysis: {ai_agent_result}
    """

    system_message = PROMPT + DATA
    messages.append(SystemMessage(content=system_message))

    response = structured_llm.invoke(messages)
    state["result"] = response.dict()

    return state


workflow = StateGraph(CaseSummarizationState)
workflow.add_node("summary", sumarize_case)
workflow.set_entry_point("summary")
workflow.add_edge("summary", END)

graph = workflow.compile()