import datetime
from pydantic import BaseModel, ConfigDict
from app.schemas.auth import UserResponse

class TicketCreate(BaseModel):
    conversation_id: int
    issue_summary: str
    priority: str = "medium"

class TicketUpdate(BaseModel):
    status: str | None = None
    priority: str | None = None
    assigned_agent_id: int | None = None

class TicketResponse(BaseModel):
    id: int
    conversation_id: int
    user_id: int
    issue_summary: str
    detected_intent: str | None = None
    priority: str
    status: str
    assigned_agent_id: int | None = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    user: UserResponse | None = None
    assigned_agent: UserResponse | None = None

    model_config = ConfigDict(from_attributes=True)
