import json
import logging
import os
import sys
from typing import Annotated, TypedDict, List, Optional, Literal
from typing_extensions import NotRequired

import networkx as nx
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from pydantic import BaseModel, Field
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END
from dotenv import load_dotenv
from langchain_core.tools import tool
from langgraph.prebuilt import ToolNode, tools_condition
from datetime import datetime
from langgraph.graph.message import add_messages
import requests
import re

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


logger.info("Hello")

GPT = ChatOpenAI(model="gpt-4o", temperature=0) #temperature=0


with open('transactions.json', 'r') as file:
    data = json.load(file)


def camel_to_snake(name):
    # Chèn _ trước chữ hoa, rồi chuyển toàn bộ về lowercase
    s1 = re.sub(r'(.)([A-Z][a-z]+)', r'\1_\2', name)
    return re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', s1).lower()

def convert_keys(obj):
    if isinstance(obj, dict):
        new_obj = {}
        for k, v in obj.items():
            new_key = camel_to_snake(k)
            new_obj[new_key] = convert_keys(v)
        return new_obj
    elif isinstance(obj, list):
        return [convert_keys(item) for item in obj]
    else:
        return obj

class Result(BaseModel):
    risk_level: Literal["low risk", "medium risk", "high risk"] = Field(...,description="")
    action: Literal["accept", "review", "reject"] = Field(...,description="")
    reasoning: List[str]
    summary: dict

class TransactionFeature(TypedDict):
    average_amount: float
    max_amount: float

class FraudDetectionState(TypedDict):
    messages: Annotated[list, add_messages]
    transaction: dict
    his_transactions: List[dict]
    error: dict
    feature: dict
    analysis_amount_result: dict
    analysis_transaction_frequency_result: dict
    result:dict


def fetch_history_transaction_node(state: FraudDetectionState)->FraudDetectionState:
    transaction_cc_num = state["transaction"]["cc_num"]
    logger.info(f"Start to fetch history transaction for card number: {transaction_cc_num}")
    
    fetch_data_url = f"{GlobalConfig.BACKEND_URL_BASE}/api/v1/transactions/ai"
    # logger.info(fetch_data_url)
    trans_date_trans_time = state["transaction"]["trans_date_trans_time"]
    if isinstance(state["transaction"]["trans_date_trans_time"], datetime): trans_date_trans_time = trans_date_trans_time.isoformat()
    params = {
        "ccNum": transaction_cc_num,
        "isFraud": False,
        "transactionBeforeDate": trans_date_trans_time,
        "pageNumber": 1,
        "pageSize": 50
    }
    headers = {
        "accept": "application/json",
        "X-API-Key": "aTE5YmSm4pnP1zySP79XmgIDrG6VbhOx"
    }
    # params = {"cc_num": transaction_cc_num}
    response = requests.get(fetch_data_url, params=params, headers=headers)
    print(params)
    items = convert_keys(response.json()["items"])

    history_transactions = []
    if response.status_code == 200:
        history_transactions = items
    else:
        print(response.status_code, response.json())
    
    # import json
    # with open('transactions.json', 'r') as file:
    #     data = json.load(file)
    # history_transactions = data["history"]

    valid_history_transaction = tools.history_data_validation(state["transaction"], history_transactions)
    state["his_transactions"] = valid_history_transaction
    logger.info(f"Finsh fetch history transaction")
    return state

llm_tools = [tools.compare_values]


tool_node = ToolNode(tools=[tools.compare_values])

def feature_extraction_node(state: FraudDetectionState)->FraudDetectionState:
    logger.info(f"Feature extraction")
    trasaction = state["transaction"]
    history_transactions = state["his_transactions"]
    max_amount, average_amount = tools.get_amount_info(history_transactions)
    max_amount_by_category, average_amount_category = tools.get_amount_info_by_category(
        history_transactions,
        trasaction["category"]
    )
    sorted_history_transaction =  tools.sort_transactions_by_date(history_transactions)

    time_difference_seconds = -1
    if len(sorted_history_transaction):
        time_difference_seconds = tools.time_difference_seconds(sorted_history_transaction[-1], trasaction)

    transaction_frequency = tools.count_transactions_by_window(sorted_history_transaction, 15)
    age = tools.calculate_age(trasaction["dob"].isoformat())

    distance_between_merchants = -1
    if len(sorted_history_transaction):
        distance_between_merchants = tools.distance_between_merchants(sorted_history_transaction[-1], trasaction)
    
    velocity = - 1
    if time_difference_seconds != -1 and time_difference_seconds != 0:
        velocity = distance_between_merchants/(time_difference_seconds/3600)

    feature = {
        "edge": age,
        "has_history_transaction": True if len (history_transactions) else False,
        "max_amount": max_amount, 
        "average_amount": average_amount,
        "max_amount_by_category": max_amount_by_category,
        "average_amount_category": average_amount_category,
        "velocity": velocity,
        "time_difference_seconds": time_difference_seconds,
        "windown_size": 15,
        "number_transaction_in_windowsize": transaction_frequency["number_transaction"],
        "average_distance_from_the_card_issuing_address_to_the_merchant": transaction_frequency["average_radius"]
    }

    print("==============")
    print(feature)
    print("==============")

    state["feature"] = feature
    logger.info(f"Feature extraction done")
    return state


def decision_node(state: FraudDetectionState)->FraudDetectionState:
    messages = []
    trasaction = state["transaction"]
    history_transactions = state["his_transactions"]
    extracted_feature = state["feature"]

    DATA = f"""#INPUT DATA
    ## Extracted Feature
    {extracted_feature}
    ## Transaction Data
    # {trasaction}
    """
    #     ## Transaction Data
    # {trasaction}
    # ## History Transaction Data
    # {history_transactions}

    RULE_STORE = "rule.json"
    with open(RULE_STORE, "r", encoding="utf-8") as file:
        data = json.load(file)
    rules = data.get("rules", [])
    str_rules = []
    for rule in rules:
        str_rules.append(rule["rule"])

    custom_rules = f"""
    # CUSTOM RULES
    {str_rules}
    """
    system_message = SYSTEM_PROMPT.PROMPT + custom_rules + DATA
    messages.append(SystemMessage(content=system_message))

    state_input = {"messages":system_message}

    structured_llm = GPT.bind_tools(llm_tools).with_structured_output(Result)
    response = structured_llm.invoke(messages)

    state["result"] = response.dict()

    return state

workflow = StateGraph(FraudDetectionState)
workflow.add_node("fetch_history_transaction", fetch_history_transaction_node)
workflow.add_node("feature_extraction", feature_extraction_node)
# workflow.add_node("analysis_amount", analysis_amount_node)
# workflow.add_node("analysis_transaction_frequency", analysis_transaction_frequency_node)
workflow.add_node("decision", decision_node)
workflow.add_node("tools", tool_node)

workflow.set_entry_point("fetch_history_transaction")
workflow.add_edge("fetch_history_transaction", "feature_extraction")
# workflow.add_edge("feature_extraction", "analysis_amount")
# workflow.add_edge("analysis_amount", "analysis_transaction_frequency")
workflow.add_edge("feature_extraction", "decision")

# workflow.add_conditional_edges("decision",tools_condition)

# workflow.add_edge("tools", "decision")
workflow.add_edge("decision", END)

graph = workflow.compile()


# state_input = {"transaction": data["transaction"]}
# state = graph.invoke(state_input)
# print(state["result"])