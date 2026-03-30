from uuid import uuid4

from src.common.constants import ALREADY_IN_USED, FIELD_INVALID, FIELD_REQUIRED, FIELDS


def get_diff(source: list[int], target: list[int]) -> list[int]:
    diff = []

    for n in source:
        if n not in target:
            diff.append(n)

    return diff


def generate_random_string() -> str:
    return str(uuid4())

def field_required(field: str) -> str:
    try:
        return FIELD_REQUIRED.format(FIELDS[field.lower()])
    except:
        return FIELD_REQUIRED.format(field)

def field_invalid(field: str) -> str:
    try:
        return FIELD_INVALID.format(FIELDS[field.lower()])
    except:
        return FIELD_INVALID.format(field)

def already_in_used(field: str) -> str:
    try:
        return ALREADY_IN_USED.format(FIELDS[field.lower()])
    except:
        return ALREADY_IN_USED.format(field)
