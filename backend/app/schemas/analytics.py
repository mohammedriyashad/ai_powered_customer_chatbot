from pydantic import BaseModel
from typing import List, Dict, Any

class OverviewResponse(BaseModel):
    total_conversations: int
    resolved_queries: int
    escalated_queries: int
    resolution_rate: float
    average_confidence: float
    average_response_time: float  # mock or database-driven avg response time in seconds
    customer_satisfaction: float  # CSAT average (1-5)

class IntentDistributionItem(BaseModel):
    intent: str
    count: int

class ConversationVolumeItem(BaseModel):
    date: str
    count: int

class ResolutionEscalationItem(BaseModel):
    status: str
    count: int

class CSATDistributionItem(BaseModel):
    rating: int
    count: int

class EvaluationMetricsResponse(BaseModel):
    accuracy: float
    precision: float
    recall: float
    f1_score: float
    intent_metrics: Dict[str, Any]
    confusion_matrix: Dict[str, Any]
