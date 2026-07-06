from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database.connection import get_db
from app.schemas.knowledge import KnowledgeBaseCreate, KnowledgeBaseUpdate, KnowledgeBaseResponse
from app.services.knowledge_service import KnowledgeService
from app.services.auth_service import get_current_user, get_current_admin
from app.models.user import User

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base / FAQ"])

@router.get("", response_model=List[KnowledgeBaseResponse])
def get_knowledge(
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Admins see all, customers only see active FAQs
    active_only = current_user.role != "admin"
    return KnowledgeService.get_all_entries(db, active_only=active_only)

@router.post("", response_model=KnowledgeBaseResponse, status_code=status.HTTP_201_CREATED)
def create_knowledge(
    payload: KnowledgeBaseCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    return KnowledgeService.create_entry(db, payload)

@router.put("/{id}", response_model=KnowledgeBaseResponse)
def update_knowledge(
    id: int,
    payload: KnowledgeBaseUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    entry = KnowledgeService.update_entry(db, id, payload)
    if not entry:
        raise HTTPException(status_code=404, detail="Knowledge base entry not found")
    return entry

@router.delete("/{id}", status_code=status.HTTP_200_OK)
def delete_knowledge(
    id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    success = KnowledgeService.delete_entry(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Knowledge base entry not found")
    return {"detail": "Knowledge base entry deleted successfully"}
