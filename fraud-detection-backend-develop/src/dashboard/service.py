from typing import Any
from fastapi import Depends
from dateutil.relativedelta import relativedelta
from src.case.repository import CaseRepository, get_case_repository
from src.common.constants import NOW
from src.common.services import BaseService
from src.dashboard.dto.response import DashboardInfoResponse
from src.fraud_history.repository import FraudHistoryRepository, get_fraud_history_repository
from src.packages.ml.client import FraudDetectorML
from src.transaction.repository import TransactionRepository, get_transaction_repository


class DashboardService(BaseService):
    def __init__(self, fraud_history_repository: FraudHistoryRepository, transaction_repository: TransactionRepository, case_repository:CaseRepository):
        self.fraud_history_repository = fraud_history_repository
        self.transaction_repository = transaction_repository
        self.case_repository = case_repository
        self.ml = FraudDetectorML()

    def _get_previous_month(self) -> tuple[int, int]:
        previous_month_date = NOW - relativedelta(months=1)
        prev_year, prev_month = previous_month_date.year, previous_month_date.month
        return prev_year, prev_month
    
    def _calculate_percentage_change(self, current: int | float, previous: int | float) -> float:
        if previous == 0:
            return 100.0 if current > 0 else 0.0
        
        return ((current - previous) / previous) * 100
    

    def _accuracy_mean(self, acc_dict: dict) -> float:
        return sum(acc_dict.values()) * 100 / len(acc_dict)

    async def get_fraud_transaction_change_percentage(self) -> tuple[float, int]:
        """Calculate percentage change in fraud transactions between current and previous month."""
        prev_year, prev_month = self._get_previous_month()

        current_frauded_transactions = await self.transaction_repository.count_fraud_transaction_monthly( NOW.year, NOW.month)
        previous_frauded_transactions = await self.transaction_repository.count_fraud_transaction_monthly(prev_year, prev_month)
        percent_change = self._calculate_percentage_change(current_frauded_transactions, previous_frauded_transactions)

        return percent_change, current_frauded_transactions
    
    async def get_open_cases_change_percentage(self) -> tuple[float, int]:
        prev_year, prev_month = self._get_previous_month()
        current_open_cases = await self.case_repository.count_open_cases_monthly( NOW.year, NOW.month)
        previous_open_cases = await self.case_repository.count_open_cases_monthly(prev_year, prev_month)
        percent_change = self._calculate_percentage_change(current_open_cases, previous_open_cases)

        return percent_change, current_open_cases
    
    async def get_potential_fraud_value_change_percentage(self) -> float:
        prev_year, prev_month = self._get_previous_month()

        current_amount_value = await self.transaction_repository.get_potential_fraud_value(NOW.year, NOW.month)
        prev_amount_value = await self.transaction_repository.get_potential_fraud_value(prev_year, prev_month)

        percent_change = self._calculate_percentage_change(current_amount_value, prev_amount_value)

        return percent_change, current_amount_value
    
    async def get_monthly_fraud_transactions_datachart(self) -> Any:
        return await self.transaction_repository.get_monthly_fraud_transactions_datachart()
    

    async def get_model_accuracy(self) -> tuple[float, float]:
        try:
            response = await self.ml.get_accuracy()
            if response is None:
                return 0.0, 0.0

            accuracy_data = response.get("data")
            if accuracy_data is None:
                return 0.0, 0.0

            current_month = accuracy_data.get("current_month_accuracy")
            last_month = accuracy_data.get("last_month_accuracy")

            if not current_month or not last_month:
                return 0.0, 0.0

            current_acc = self._accuracy_mean(current_month)
            previous_acc = self._accuracy_mean(last_month)
            percent_change = self._calculate_percentage_change(current_acc, previous_acc)

            return percent_change, current_acc
        except Exception:
            return 0.0, 0.0
    
    async def dashboard_info(self) -> DashboardInfoResponse:
        percent_change_frauded_transactions, current_frauded_transactions = await self.get_fraud_transaction_change_percentage()
        fraud_value_precent_change, current_fraud_value = await self.get_potential_fraud_value_change_percentage()
        percent_change_open_cases, current_open_cases = await self.get_open_cases_change_percentage()
        raw_monthly_frauds = await self.get_monthly_fraud_transactions_datachart()
        acc_percent_change, current_acc = await self.get_model_accuracy()

        return DashboardInfoResponse(
            current_frauded_transactions=current_frauded_transactions,
            percent_change_frauded_transactions=percent_change_frauded_transactions,
            potential_fraud_value = current_fraud_value,
            fraud_value_precent_change=fraud_value_precent_change,
            current_open_cases=current_open_cases,
            percent_change_open_cases=percent_change_open_cases,
            monthly_fraud_datachart=[dict(row) for row in raw_monthly_frauds],
            acc_percent_change = acc_percent_change,
            current_acc = current_acc
        )

async def get_dashboard_service(
    fraud_history_repository: FraudHistoryRepository = Depends(get_fraud_history_repository),
    transaction_repository: TransactionRepository = Depends(get_transaction_repository),
    case_repository: CaseRepository = Depends(get_case_repository)
) -> DashboardService:
    return DashboardService(fraud_history_repository, transaction_repository, case_repository)