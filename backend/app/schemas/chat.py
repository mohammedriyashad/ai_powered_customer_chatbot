import datetime
from pydantic import BaseModel, ConfigDict
from typing import Dict, Any, List

class MessageCreate(BaseModel):
    content: str

class IntentPredictionResponse(BaseModel):
    predicted_intent: str
    confidence: float
    entities: Dict[str, Any]

    model_config = ConfigDict(from_attributes=True)

class MessageResponse(BaseModel):
    id: int
    conversation_id: int
    sender: str  # 'bot', 'customer', 'agent'
    content: str
    created_at: datetime.datetime
    prediction: IntentPredictionResponse | None = None

    model_config = ConfigDict(from_attributes=True)

class ConversationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    status: str  # 'active', 'escalated', 'resolved'
    context_metadata: Dict[str, Any]
    created_at: datetime.datetime
    updated_at: datetime.datetime

    model_config = ConfigDict(from_attributes=True)

class ConversationDetailResponse(ConversationResponse):
    messages: List[MessageResponse] = []

    model_config = ConfigDict(from_attributes=True)
