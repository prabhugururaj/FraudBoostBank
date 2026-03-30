from src.common.database.base_model import Base
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column



class CustomModel(Base):

    __tablename__ = "custom_model"

    model_name: Mapped[str]  = mapped_column(String(225), nullable=False)
    model_url: Mapped[str] = mapped_column(String(255), nullable=False)
    auth_token: Mapped[str] = mapped_column(String(255), nullable=True)



