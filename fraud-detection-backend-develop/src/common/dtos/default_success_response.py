from pydantic import BaseModel


class DefaultSuccessResponse(BaseModel):
    success: bool = True
