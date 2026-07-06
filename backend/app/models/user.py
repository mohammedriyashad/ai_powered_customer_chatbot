import datetime
from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship
from app.database.connection import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="customer", nullable=False)  # 'customer' or 'admin'
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    conversations = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    tickets = relationship("EscalationTicket", back_populates="user", foreign_keys="[EscalationTicket.user_id]")
    assigned_tickets = relationship("EscalationTicket", back_populates="assigned_agent", foreign_keys="[EscalationTicket.assigned_agent_id]")
