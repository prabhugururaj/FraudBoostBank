from datetime import datetime, date
import json
import httpx
from src.common.exceptions.validation_exception import BadRequestException, ConnectionNotFound
from src.common.settings import Settings

settings = Settings()

url = settings.ML_API_URL

class FraudDetectorML:

    async def get_ml_model_info(self, model_name: str):
        
        async with httpx.AsyncClient(timeout=30) as client:
            try:
                params = {
                    "model_name": model_name
                }
                response = await client.get(f'{url}/info', params=params)
                response.raise_for_status()

                return response.json()
            
            except httpx.HTTPStatusError as e:
                print("HTTP error:", e.response.status_code, e.response.text)
            except json.decoder.JSONDecodeError:
                print("Response is not valid JSON:", response.text)
                
    async def ml_detect(self, model_url: str, transaction: dict):
        parsed_transaction = self._convert_data(transaction)
        async with httpx.AsyncClient(timeout=30) as client:
            try:
                response = await client.post(model_url, json=parsed_transaction)
                response.raise_for_status()
                return response.json()
            
            except httpx.HTTPStatusError as e:
                print("HTTP error:", e.response.status_code, e.response.text)
                raise BadRequestException(e.response.text)
            except json.decoder.JSONDecodeError:
                print("Response is not valid JSON:", response.text)
                raise BadRequestException(response.text)
            except Exception as e:
                raise ConnectionNotFound(str(e))
            
    async def get_accuracy(self) -> dict:
        async with httpx.AsyncClient(timeout=30) as client:
            try:
                response = await client.get(f'{url}/accuracy')
                response.raise_for_status()
                return response.json()
            except httpx.HTTPStatusError as e:
                print("HTTP error:", e.response.status_code, e.response.text)
                
    def _convert_data(self, obj: dict) -> dict:
        def convert(key, value):
            if key == "trans_date_trans_time":
                return value.strftime('%Y-%m-%d %H:%M:%S')

            if isinstance(value, (datetime, date)):
                return value.isoformat()
            return value

        return {k: convert(k, v) for k, v in obj.items()}
    
