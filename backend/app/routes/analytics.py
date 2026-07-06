from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
from app.database.connection import get_db
from app.schemas.analytics import (
    OverviewResponse, 
    IntentDistributionItem, 
    ConversationVolumeItem, 
    ResolutionEscalationItem, 
    CSATDistributionItem,
    EvaluationMetricsResponse
)
from app.services.analytics_service import AnalyticsService
from app.services.auth_service import get_current_admin
from app.models.user import User

router = APIRouter(prefix="/analytics", tags=["Analytics & Reporting"])

@router.get("/overview", response_model=OverviewResponse)
def get_overview(
    current_admin: User = Depends(get_current_admin), 
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_overview_metrics(db)

@router.get("/intents", response_model=List[IntentDistributionItem])
def get_intents(
    current_admin: User = Depends(get_current_admin), 
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_intent_distribution(db)

@router.get("/conversations", response_model=List[ConversationVolumeItem])
def get_conversations_volume(
    current_admin: User = Depends(get_current_admin), 
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_conversation_volume(db)

@router.get("/resolution-escalation", response_model=List[ResolutionEscalationItem])
def get_resolution_escalation(
    current_admin: User = Depends(get_current_admin), 
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_resolution_vs_escalation(db)

@router.get("/csat", response_model=List[CSATDistributionItem])
def get_csat(
    current_admin: User = Depends(get_current_admin), 
    db: Session = Depends(get_db)
):
    return AnalyticsService.get_csat_distribution(db)

@router.get("/evaluation", response_model=EvaluationMetricsResponse)
def get_evaluation(
    current_admin: User = Depends(get_current_admin)
):
    return AnalyticsService.get_evaluation_metrics()
