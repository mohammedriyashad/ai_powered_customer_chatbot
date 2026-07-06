from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database.connection import get_db
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.schemas.chat import (
    MessageCreate, 
    MessageResponse, 
    ConversationResponse, 
    ConversationDetailResponse
)
from app.schemas.feedback import FeedbackCreate, FeedbackResponse
from app.services.auth_service import get_current_user, get_current_admin
from app.services.chat_service import ChatService
from app.models.feedback import Feedback

router = APIRouter(prefix="/chat", tags=["Chat & Conversations"])

class SendMessagePayload(BaseModel):
    content: str
    conversation_id: Optional[int] = None

class AgentMessagePayload(BaseModel):
    content: str
    conversation_id: int

@router.post("/message", response_model=MessageResponse)
def send_message(payload: SendMessagePayload, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    conv_id = payload.conversation_id
    
    # If no conversation ID, create a new conversation
    if not conv_id:
        # Generate a nice starting title from the first 5 words of user message
        words = payload.content.split()
        title = " ".join(words[:5]) + ("..." if len(words) > 5 else "")
        if not title:
            title = "New Chat"
        conv = ChatService.create_conversation(db, user_id=current_user.id, title=title)
        conv_id = conv.id
    else:
        # Verify conversation belongs to user
        conv = ChatService.get_conversation_by_id(db, conv_id, current_user.id)
        if not conv:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
            
    # Process message and generate AI reply
    bot_msg = ChatService.process_customer_message(db, conv_id, current_user.id, payload.content)
    if not bot_msg:
         raise HTTPException(status_code=500, detail="Failed to process message")
         
    return bot_msg

@router.post("/message-agent", response_model=MessageResponse)
def send_agent_message(payload: AgentMessagePayload, current_admin: User = Depends(get_current_admin), db: Session = Depends(get_db)):
    """
    Endpoint for Support Agents (Admins) to send messages to escalated conversations.
    """
    conv = db.query(Conversation).filter(Conversation.id == payload.conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    if conv.status != "escalated":
        raise HTTPException(
            status_code=400, 
            detail="You can only send agent messages to escalated conversations"
        )
        
    # Save agent message
    agent_msg = Message(
        conversation_id=conv.id,
        sender="agent",
        content=payload.content
    )
    db.add(agent_msg)
    db.commit()
    db.refresh(agent_msg)
    
    return agent_msg

@router.get("/conversations", response_model=List[ConversationResponse])
def get_conversations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Returns user conversations. If user is admin, returns all conversations in the system.
    """
    if current_user.role == "admin":
        return db.query(Conversation).order_by(Conversation.updated_at.desc()).all()
    return ChatService.get_user_conversations(db, current_user.id)

@router.get("/conversations/{id}", response_model=ConversationDetailResponse)
def get_conversation(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    conv = db.query(Conversation).filter(Conversation.id == id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    # Security check: customers can only view their own conversations
    if current_user.role != "admin" and conv.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this conversation")
        
    # Query messages
    messages = db.query(Message).filter(Message.conversation_id == id).order_by(Message.created_at.asc()).all()
    
    # Structure response
    response_data = ConversationDetailResponse.model_validate(conv)
    response_data.messages = messages
    return response_data

@router.delete("/conversations/{id}", status_code=status.HTTP_200_OK)
def delete_conversation(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    success = ChatService.delete_conversation(db, id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found or unauthorized")
    return {"detail": "Conversation deleted successfully"}

@router.post("/feedback", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Verify conversation owner
    conv = db.query(Conversation).filter(Conversation.id == payload.conversation_id, Conversation.user_id == current_user.id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found or unauthorized")
        
    # Save feedback
    feedback = Feedback(
        conversation_id=payload.conversation_id,
        rating=payload.rating,
        comment=payload.comment
    )
    db.add(feedback)
    
    # Mark conversation as resolved when feedback is submitted
    conv.status = "resolved"
    
    db.commit()
    db.refresh(feedback)
    return feedback
