import os
from dotenv import load_dotenv

load_dotenv()

class GlobalConfig:
    OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
    BACKEND_URL_BASE = os.getenv("BACKEND_URL_BASE")
    BACKEND_API_KEY = os.getenv("BACKEND_API_KEY")