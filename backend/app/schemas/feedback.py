import datetime
from pydantic import BaseModel, ConfigDict

class FeedbackCreate(BaseModel):
    conversation_id: int
    rating: int  # 1-5
    comment: str | None = None

class FeedbackResponse(BaseModel):
    id: int
    conversation_id: int
    rating: int
    comment: str | None = None
    created_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)
