from datetime import datetime, date
from sqlalchemy import Enum
from src.common.database.base_model import Base
from sqlalchemy import DateTime, String, Float, Integer, Boolean, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.inspection import inspect
from src.transaction.enum import FraudLevel



class Transaction(Base):
    __tablename__ = "transaction"

    trans_date_trans_time: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    cc_num: Mapped[str] = mapped_column(String(255), nullable=False)
    merchant: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    amt: Mapped[float] = mapped_column(Float, nullable=False)
    first: Mapped[str] = mapped_column(String(100), nullable=False)
    last: Mapped[str] = mapped_column(String(100), nullable=False)
    gender: Mapped[str] = mapped_column(String(100), nullable=False)
    street: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    zip: Mapped[int] = mapped_column(Integer, nullable=False)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    long: Mapped[float] = mapped_column(Float, nullable=False)
    city_pop: Mapped[int] = mapped_column(Integer, nullable=False)
    job: Mapped[str] = mapped_column(String(100), nullable=False)
    dob: Mapped[date] = mapped_column(Date, nullable=False)
    trans_num: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    unix_time: Mapped[int] = mapped_column(Integer, nullable=False)
    merch_lat: Mapped[float] = mapped_column(Float, nullable=False)
    merch_long: Mapped[float] = mapped_column(Float, nullable=False)
    merch_zipcode: Mapped[float] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(100), nullable=True, default=None)
    fraud_level: Mapped[FraudLevel] = mapped_column(Enum(FraudLevel), nullable=True, default=FraudLevel.LOW_RISK)
    
    @property
    def full_name(self):
        return self.first + ' ' + self.last
    
    @property
    def address(self):
        return self.street + ' ' + self.city + ', ' + self.state
    
    @property
    def amount(self):
        return self.amt

    @property
    def credit_card_number(self):
        return self.cc_num

    @property
    def date_of_birth(self):
        return self.dob
    
    @property
    def time(self):
        return datetime.fromtimestamp(self.unix_time)
    
    def to_dict(self):
        return {
            c.key: getattr(self, c.key)
            for c in inspect(self).mapper.column_attrs
        }





   