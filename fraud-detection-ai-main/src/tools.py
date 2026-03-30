
from math import radians, cos, sin, asin, sqrt
from datetime import datetime
import requests
from typing import List, Dict, Optional
from datetime import datetime, timedelta
from math import radians, sin, cos, sqrt, atan2

from langchain_core.tools import tool

def history_data_validation(transaction: dict, his_transtactions: list):
    # TODO: Add other conditions
    tran_cc_num = transaction.get("transaction", None)
    valid_his_transactions = []
    for his_transaction in his_transtactions:
        his_cc_num = his_transaction.get("transaction", None)
        if tran_cc_num == his_cc_num:
            valid_his_transactions.append(his_transaction)

    return valid_his_transactions


def haversine(lat1, lon1, lat2, lon2):
    """
    Calculate the great-circle distance between two points 
    on the Earth specified by latitude and longitude.

    Parameters:
    - lat1, lon1: Latitude and longitude of point 1 (in decimal degrees)
    - lat2, lon2: Latitude and longitude of point 2 (in decimal degrees)

    Returns:
    - Distance in kilometers
    """
    R = 6371  # Radius of Earth in kilometers

    # Convert decimal degrees to radians
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])

    # Apply haversine formula
    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = sin(dlat / 2)**2 + cos(lat1) * cos(lat2) * sin(dlon / 2)**2
    c = 2 * asin(sqrt(a))

    distance = R * c
    return distance


def compute_distance(lat1, lon1, lat2, lon2, flight_distance=False):
    if flight_distance:
        return -1
    else:
        return haversine(lat1, lon1, lat2, lon2)
    
    
def compute_inter_transaction_time(last, current, unit="hour"):
    """
    Compute time difference between two transaction timestamps.

    Args:
        last (str): ISO timestamp string of the previous transaction (e.g. "2019-01-01T00:00:18")
        current (str): ISO timestamp string of the current transaction (e.g. "2019-01-01T00:01:00")
        unit (str): Time unit for the result: "second", "minute", or "hour" (default is "hour")

    Returns:
        float: Time difference in specified unit. Returns None if last is None.

    Raises:
        ValueError: If last timestamp is after current timestamp or unit is invalid.
    """
    if last is None or current is None:
        return None

    fmt = "%Y-%m-%dT%H:%M:%S"
    last_dt = datetime.strptime(last, fmt)
    current_dt = datetime.strptime(current, fmt)

    if last_dt > current_dt:
        raise ValueError(f"'last' timestamp ({last}) is after 'current' timestamp ({current})")

    delta = current_dt - last_dt
    seconds = delta.total_seconds()

    if unit == "second":
        return seconds
    elif unit == "minute":
        return seconds / 60
    elif unit == "hour":
        return seconds / 3600
    else:
        raise ValueError("Invalid unit. Use 'second', 'minute', or 'hour'.")


def compute_average_payment_radius(his_transactions):
    radiuses = []
    max_radius = 0
    for transaction in his_transactions:
        lat1 = transaction.get("lat", None)
        long1 = transaction.get("long", None)
        lat2 = transaction.get("merch_lat", None)
        long2 = transaction.get("merch_long", None)
        radius = compute_distance(lat1, long1, lat2, long2)
        if radius > max_radius:
            max_radius = radius
        radiuses.append(radius)
    return sum(radiuses)/len(radiuses), max_radius


def get_history_transaction(acc_num):
    try:
        response = requests.get(f"http://192.168.1.11:8989/api/v1/mockbe/transactions?cc_num={acc_num}")
        response.raise_for_status()
        data = response.json()
        return data
    except Exception as e:
        return {"error": str(e)}


def get_amount_info(his_transactions):
    max_amt = 0
    amounts = []
    for tran in his_transactions:
        amounts.append(tran["amt"])
        if tran["amt"] > max_amt:
            max_amt = tran["amt"]
    avrage = 0
    if len (amounts): 
        avrage = sum(amounts)/len(amounts)
    return max_amt, avrage


def get_amount_info_by_category(his_transactions, category):
    max_amt = 0
    amounts = []
    for tran in his_transactions:
        if tran["category"] == category:
            amounts.append(tran["amt"])
            if tran["amt"] > max_amt:
                max_amt = tran["amt"]
    avrage = 0
    if len (amounts): 
        avrage = sum(amounts)/len(amounts)
    return max_amt, avrage


def sort_transactions_by_date(transactions: List[Dict]) -> List[Dict]:
    sorted_transactions = sorted(
        transactions,
        key=lambda x: datetime.fromisoformat(x["trans_date_trans_time"])
    )
    return sorted_transactions


def time_difference_seconds(trans1: dict, trans2: dict) -> float:
    trans_date_trans_time_1 = trans1["trans_date_trans_time"]
    trans_date_trans_time_2 = trans2["trans_date_trans_time"]
    if isinstance(trans_date_trans_time_1, datetime): trans_date_trans_time_1 = trans_date_trans_time_1.isoformat()
    if isinstance(trans_date_trans_time_2, datetime): trans_date_trans_time_2 = trans_date_trans_time_2.isoformat()
    dt1 = datetime.fromisoformat(trans_date_trans_time_1)
    dt2 = datetime.fromisoformat(trans_date_trans_time_2)
    
    delta = abs((dt1 - dt2).total_seconds())
    
    return delta


from datetime import datetime, timedelta
from math import radians, sin, cos, sqrt, atan2

def haversine_distance(lat1, lon1, lat2, lon2):
    """
    Tính khoảng cách Haversine giữa 2 điểm (km)
    """
    R = 6371.0  # bán kính Trái Đất km
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = sin(dlat/2)**2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return R * c

def count_transactions_by_window(transactions: list, window_size_days: int) -> dict:
    # Chuyển đổi và sắp xếp theo thời gian
    transactions_dt = [
        (datetime.fromisoformat(t["trans_date_trans_time"]), t)
        for t in transactions
    ]
    transactions_dt.sort(key=lambda x: x[0])

    if not transactions_dt:
        return {"number_transaction": [], "average_radius": []}

    start_time = transactions_dt[0][0]
    end_time = transactions_dt[-1][0]

    number_transaction = []
    average_radius = []

    current_window_start = start_time

    while current_window_start <= end_time:
        current_window_end = current_window_start + timedelta(days=window_size_days)

        # Lọc các giao dịch trong window
        transactions_in_window = [
            t for dt, t in transactions_dt
            if current_window_start <= dt < current_window_end
        ]

        # Đếm giao dịch
        number_transaction.append(len(transactions_in_window))

        # Tính khoảng cách trung bình
        if transactions_in_window:
            distances = [
                haversine_distance(
                    t["lat"], t["long"],
                    t["merch_lat"], t["merch_long"]
                )
                for t in transactions_in_window
            ]
            avg_distance = sum(distances) / len(distances)
        else:
            avg_distance = 0.0

        average_radius.append(avg_distance)

        # Tiếp tục window tiếp theo
        current_window_start = current_window_end

    return {
        "number_transaction": number_transaction,
        "average_radius": average_radius
    }



from datetime import date

def calculate_age(dob_str: str) -> int:
    print(dob_str)
    dob = date.fromisoformat(dob_str)
    today = date.today()               
    age = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1
    return age


def distance_between_merchants(transaction1, transaction2):
    R = 6371.0 
    lat1 = radians(transaction1['merch_lat'])
    lon1 = radians(transaction1['merch_long'])
    lat2 = radians(transaction2['merch_lat'])
    lon2 = radians(transaction2['merch_long'])

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = sin(dlat / 2)**2 + cos(lat1) * cos(lat2) * sin(dlon / 2)**2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    distance = R * c
    return distance


def get_latest_transaction(transactions: List[Dict]) -> Optional[Dict]:
    if not transactions:
        return None
    
    latest_transaction = max(
        transactions,
        key=lambda x: datetime.fromisoformat(x["trans_date_trans_time"])
    )
    return latest_transaction


@tool
def compare_values(a: float, b: float) -> str:
    """
    Compare two numeric values and return the larger one.

    Args:
        a (float): The first value.
        b (float): The second value.

    Returns:
        str: A message indicating which value is greater, or if they are equal.
    """
    if a > b:
        return f"{a} is greater than {b}"
    elif a < b:
        return f"{b} is greater than {a}"
    else:
        return f"{a} is equal to {b}"