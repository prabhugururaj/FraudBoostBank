from src.common.database.base_model import Base
from sqlalchemy import String, Float, BigInteger, ForeignKey, Text, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship



class FraudHistory(Base):
    __tablename__ = "fraud_histories"

    transaction_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("transaction.id"), nullable=False
    )
    fraud_detect_by: Mapped[str] = mapped_column(String(100), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=True)
    risk_score: Mapped[float] = mapped_column(Float, nullable=True)
    rule_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("rules.id"), nullable=True
    )

    reason_by_steps: Mapped[list[dict]] = mapped_column(JSON, nullable=True)

    transaction: Mapped["Transaction"] = relationship(
        "Transaction"
    )
    
    rule: Mapped["Rule"] = relationship(
        "Rule", back_populates="fraud_histories"
    )