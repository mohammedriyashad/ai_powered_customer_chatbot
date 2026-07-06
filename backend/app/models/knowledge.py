import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean
from app.database.connection import Base

class KnowledgeBaseEntry(Base):
    __tablename__ = "knowledge_base"
    
    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, nullable=False)
    question = Column(String, nullable=False)
    answer = Column(Text, nullable=False)
    keywords = Column(String, nullable=False)  # comma separated keywords
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow, nullable=False)
