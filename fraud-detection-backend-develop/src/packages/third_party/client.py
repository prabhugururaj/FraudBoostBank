import json
import os
from typing import Any

class ThirdPartyClient:
    
    def get_input_labels(self):
        mockup_path = os.path.join(os.path.dirname(__file__), 'mockup.json')
        with open(mockup_path, 'r') as f:
            data = json.load(f)
        return list(
            {
                "name": key,
                "type": self._get_type(data[key])
            } for key in data.keys()
        )
        
    def get_data(self):
        mockup_path = os.path.join(os.path.dirname(__file__), 'mockup.json')
        with open(mockup_path, 'r') as f:
            data = json.load(f)
        return data
    
    @staticmethod 
    def _get_type(value: Any):
        if isinstance(value, bool):
            return "boolean"
        
        if isinstance(value, int):
            return "number"
        
        if isinstance(value, float):
            return "number"
        
        return "string"