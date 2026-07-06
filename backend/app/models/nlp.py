import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database.connection import Base

class IntentPrediction(Base):
    __tablename__ = "intent_predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(Integer, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    predicted_intent = Column(String, nullable=False)
    confidence = Column(Float, nullable=False)
    entities = Column(JSON, default=dict, nullable=False)  # stores order_id, product, date, etc.
    created_at = Column(DateTime, default=datetime.datetime.utcnow, nullable=False)
    
    message = relationship("Message", back_populates="prediction")
