from pydantic import BaseModel


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "access_token": (
                        "eyJhbGciOiJIUzI1"
                        "NiIsInR5cCI6IkpXV"
                        "CJ9.eyJzdWIiOiJ0"
                        "ZXN0dXNlciIsImV4cCI"
                        "6MTcxMjgyOTQ3OCwidHlwZSI6I"
                    ),
                    "refresh_token": (
                        "eyJhbGciOiJIUzI1N"
                        "iIsInR5cCI6IkpXVCJ9"
                        ".eyJzdWIiOiJ0ZXN0d"
                        "XNlciIsImV4cCI6MTcx"
                        "MzY5MTY3OCwidHlw"
                    ),
                    "token_type": "bearer",
                }
            ]
        }
    }
    
class CheckSignUpGoogleResponse(BaseModel):
    is_signup_by_google: bool
