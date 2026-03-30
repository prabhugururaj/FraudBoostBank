from datetime import datetime
from src.common.database.base_model import Base
from sqlalchemy import Text, JSON, String, TIMESTAMP, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.inspection import inspect

class Rule(Base):
    __tablename__ = "rules"
    decision_function_name: Mapped[str] = mapped_column(String(255), nullable=False)
    rule_params: Mapped[JSON] = mapped_column(JSON, nullable=False)
    is_use_ml_score: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    aggregation_field: Mapped[JSON] = mapped_column(JSON, nullable=True)

    deleted_at: Mapped[datetime] = mapped_column(
        TIMESTAMP(timezone=True), nullable=True
    )

    fraud_histories = relationship("FraudHistory", back_populates="rule")
    
    case = relationship("Case", back_populates="rule")
    
    def to_dict(self):
        return {
            c.key: getattr(self, c.key)
            for c in inspect(self).mapper.column_attrs
        }