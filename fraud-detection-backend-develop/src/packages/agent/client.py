from datetime import date, datetime
import json
import httpx
from src.common.exceptions.validation_exception import ConnectionNotFound
from src.common.settings import Settings

settings = Settings()

ai_agent_api_url = f"{settings.AI_API_URL}/ai/agents"
ai_summarization_api_url = f"{settings.AI_API_URL}/ai/case_summarization"

class FraudDetectorAgent:
    
    async def get_summarize(self, transaction: dict, rule_params: dict, ml_results: list[dict] = None, ai_agent_result: dict = None):
        parsed_transaction = self._convert_data(transaction)
        
        async with httpx.AsyncClient(timeout=30) as client:
            try:
                json_body = {
                        "transaction": parsed_transaction,
                        "rules": rule_params,
                        "ml_result": ml_results,
                        "ai_agent_result": ai_agent_result
                    }
                response = await client.post(ai_summarization_api_url, json=json_body)
                response.raise_for_status()
                print('Response by AI Summary:', response.json())
                return response.json()
            
            except httpx.HTTPStatusError as e:
                print("HTTP error:", e.response.status_code, e.response.text)
            except json.decoder.JSONDecodeError:
                print("Response is not valid JSON:", response.text)
            except Exception as e:
                raise ConnectionNotFound(str(e))

    async def agent_detect(self, transaction: dict, ml_score: float = None, ml_explain: dict = None):
        parsed_transaction = self._convert_data(transaction)
        
        async with httpx.AsyncClient(timeout=30) as client:
            try:
                json_body = {
                    "transaction": parsed_transaction,
                    "ml_score": ml_score,
                    "ml_explain": ml_explain,
                }

                print("json_body", json_body)
                response = await client.post(ai_agent_api_url, json=json_body)
                response.raise_for_status()
                print('Response by AI:', response.json())
                return response.json()
            
            except httpx.HTTPStatusError as e:
                print("HTTP error:", e.response.status_code, e.response.text)
            except json.decoder.JSONDecodeError:
                print("Response is not valid JSON:", response.text)
            except Exception as e:
                raise ConnectionNotFound(str(e))
                
    def _convert_data(self, obj: dict) -> dict:
        def convert(key, value):
            if key in {"zip", "merch_zipcode"}:
                return str(value)

            if isinstance(value, (datetime, date)):
                return value.isoformat()
            return value

        return {k: convert(k, v) for k, v in obj.items()}
