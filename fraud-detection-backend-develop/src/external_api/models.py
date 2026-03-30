from src.common.database.base_model import Base
from sqlalchemy import Text, JSON, String, TIMESTAMP, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship


class ExternalAPI(Base):
    __tablename__ = "external_api"
    
    api_name: Mapped[str] = mapped_column(String(255), nullable=False)
    api_url: Mapped[str] = mapped_column(String(255), nullable=False)
    api_key: Mapped[str] = mapped_column(String(255), nullable=False)
    api_doc_url: Mapped[str] = mapped_column(String(255), nullable=True)





