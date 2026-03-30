from datetime import datetime, timedelta, timezone

from jose import jwt

from src.auth.dtos.response.token_response import TokenResponse
from src.common.constants import EXPIRED_TOKEN
from src.common.exceptions.validation_exception import BadRequestException
from src.common.settings import Settings

from src.common.utils.data_utils import field_invalid

settings = Settings()


def create_access_token(email: str) -> str:
    expire: datetime = datetime.now(timezone.utc) + timedelta(
        seconds=settings.ACCESS_TOKEN_EXPIRE
    )
    data: dict = {
        "sub": email,
        "exp": expire,
        "type": "access",
    }
    return jwt.encode(data, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(email: str) -> str:
    expire: datetime = datetime.now(timezone.utc) + timedelta(
        seconds=settings.REFRESH_TOKEN_EXPIRE
    )
    data: dict = {
        "sub": email,
        "exp": expire,
        "type": "refresh",
    }
    return jwt.encode(data, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def generate_access_token(email: str) -> TokenResponse:
    return TokenResponse(
        access_token=create_access_token(email),
        refresh_token=create_refresh_token(email),
        token_type="bearer",
    )


def create_token(payload: dict, expire_duration: int = 900) -> str:
    expire: datetime = datetime.now(timezone.utc) + timedelta(
        seconds=expire_duration
    )

    payload = {
        **payload,
        "exp": expire,
    }

    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str):
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except Exception as e:
        print(e)
        if e and "Signature has expired" in str(e):
            raise BadRequestException(EXPIRED_TOKEN)
        raise BadRequestException(field_invalid("token"))


def get_email_from_token(token: str) -> str:
    payload: dict = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    email: str = payload.get("sub")
    return email
