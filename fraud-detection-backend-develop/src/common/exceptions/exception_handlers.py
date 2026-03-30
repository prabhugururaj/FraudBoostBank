from typing import Any
from fastapi import Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from src.common.constants import EMAIL_INVALID, EMAIL_MAX_LENGTH
from src.common.utils.data_utils import field_required

async def validation_exception_handler(request: Request, exc: RequestValidationError):
    details = exc.errors()
    for error in details:
        print(error)
        match error["type"]:
            case "value_error":
                if len(error["loc"]) and error["loc"][1] == "email":
                    msg = convert_email_error_message(error)
                else:
                    msg = error["msg"]
            case "missing":
                if len(error["loc"]) > 1:
                    msg = field_required(error["loc"][1])
                else:
                    msg = error["msg"]
            case _:
                msg = error["msg"]
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content=jsonable_encoder({"detail": msg}),
    )

def convert_email_error_message(error: Any) -> str:
    input = error["input"].strip()
    if len(input) > 320:
        return EMAIL_MAX_LENGTH

    return EMAIL_INVALID
