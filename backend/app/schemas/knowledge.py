import datetime
from pydantic import BaseModel, ConfigDict

class KnowledgeBaseCreate(BaseModel):
    category: str
    question: str
    answer: str
    keywords: str
    is_active: bool = True

class KnowledgeBaseUpdate(BaseModel):
    category: str | None = None
    question: str | None = None
    answer: str | None = None
    keywords: str | None = None
    is_active: bool | None = None

class KnowledgeBaseResponse(BaseModel):
    id: int
    category: str
    question: str
    answer: str
    keywords: str
    is_active: bool
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)
