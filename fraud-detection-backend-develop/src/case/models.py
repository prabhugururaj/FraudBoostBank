from sqlalchemy import Enum
from src.case.enums import CasePriority, CaseStatus
from src.common.database.base_model import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import JSON, BigInteger, ForeignKey, Text


class Case(Base):

    __tablename__ = "cases"
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id"), nullable=True
    )
    rule_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("rules.id"), nullable=False
    )
    aggregation_field: Mapped[JSON] = mapped_column(JSON, nullable=False)
    case_name: Mapped[str] = mapped_column(Text, nullable=True)

    subject: Mapped[str] = mapped_column(Text, nullable=True)
    
    user: Mapped["User"] = relationship(
        "User", lazy="selectin"
    )
    rule: Mapped["Rule"] = relationship(
        "Rule", lazy="selectin"
    )
    status: Mapped[CaseStatus] = mapped_column(Enum(CaseStatus), nullable=True, default=CaseStatus.OPEN)
    priority: Mapped[CasePriority] = mapped_column(Enum(CasePriority), nullable=True)