from src.common.database.base_model import Base
from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column



class Setting(Base):
    __tablename__ = "settings"

    model_name: Mapped[str] = mapped_column(String(255), nullable=False)





   