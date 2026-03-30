from typing import get_args, get_origin
from datetime import datetime, date
from sqlalchemy.orm import Mapped

def get_python_type(model_cls, field_name: str):
    annotation = model_cls.__annotations__.get(field_name)
    origin = get_origin(annotation)
    if origin is Mapped:
        return get_args(annotation)[0]
    return annotation


def cast_value(model_cls, field_name: str, value):
    py_type = get_python_type(model_cls, field_name)

    if py_type is datetime:
        return datetime.fromisoformat(value)

    if py_type is date:
        return date.fromisoformat(value)
    
    return py_type(value)