import os

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

load_dotenv()

class Settings(BaseSettings):
    API_PATH: str = "/api/v1"
    PROJECT_NAME: str = "Fraud AI PoC API Server"
    PROJECT_DESCRIPTION: str = "Fraud AI PoC API Server"
    PROJECT_VERSION: str = "0.1.0"
    
    ACCESS_TOKEN_EXPIRE: int = 21600
    REFRESH_TOKEN_EXPIRE: int = 43200
    SECRET_KEY: str = os.getenv("SECRET_KEY", "")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")

    # 데이터베이스 설정
    DATABASE_HOST: str = os.getenv("DATABASE_HOST", "localhost")
    DATABASE_PORT: str = os.getenv("DATABASE_PORT", "5432")
    DATABASE_USER: str = os.getenv("DATABASE_USER", "test")
    DATABASE_PASSWORD: str = os.getenv("DATABASE_PASSWORD", "12345")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "")
    POOL_SIZE: str = os.getenv("POOL_SIZE", "0")
    MAX_OVERFLOW: str = os.getenv("MAX_OVERFLOW", "0")
    POOL_RECYCLE: str = os.getenv("POOL_RECYCLE", "0")
    

    DATABASE_URL: str = f"postgresql://{DATABASE_USER}:{DATABASE_PASSWORD}@{DATABASE_HOST}:{DATABASE_PORT}/{DATABASE_NAME}"
    ASYNC_DATABASE_URL: str = f"postgresql+asyncpg://{DATABASE_USER}:{DATABASE_PASSWORD}@{DATABASE_HOST}:{DATABASE_PORT}/{DATABASE_NAME}"

    # Administrator account information
    ADMIN_EMAIL: str = os.getenv("ADMIN_EMAIL", "admin@email.com")
    ADMIN_PASS: str = os.getenv("ADMIN_PASS", "Aa@12345")


    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_API_KEY: str
    MODEL_NAME: str = "gpt-4.1"
    
    
    AI_API_KEY: str = os.getenv("AI_API_KEY", "")

    AI_API_URL: str = os.getenv("AI_API_URL", "http://10.4.41.22:8200/api/v1")
    
    ML_API_URL: str = os.getenv("ML_API_URL", "http://10.4.41.22:8084/api/v1/ai/ml")
    ML_DEFAULT_MODEL: str = os.getenv("ML_DEFAULT_MODEL", "xgboost")

    model_config = SettingsConfigDict(case_sensitive=True, env_file=".env")
