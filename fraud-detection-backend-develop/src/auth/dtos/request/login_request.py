from pydantic import BaseModel, EmailStr, model_validator
from src.common.exceptions.validation_exception import ValidationException
from src.common.utils.data_utils import field_invalid


class LoginRequest(BaseModel):
    email: EmailStr
    password: str

    model_config = {
        "json_schema_extra": {
            "examples": [{"email": "testuser1@gmail.com", "password": "test"}]
        }
    }

    @model_validator(mode="after")
    def check_validations(self) -> "LoginRequest":
        password = self.password.strip()

        if not password:
            raise ValidationException(field_invalid('password'))

        return self