from sqlalchemy.orm import Session
from app.models.ticket import EscalationTicket
from app.models.conversation import Conversation
from app.schemas.ticket import TicketCreate, TicketUpdate

class TicketService:
    @staticmethod
    def get_all_tickets(db: Session):
        return db.query(EscalationTicket).order_by(EscalationTicket.created_at.desc()).all()

    @staticmethod
    def get_ticket_by_id(db: Session, ticket_id: int):
        return db.query(EscalationTicket).filter(EscalationTicket.id == ticket_id).first()

    @staticmethod
    def get_ticket_by_conversation_id(db: Session, conv_id: int):
        return db.query(EscalationTicket).filter(EscalationTicket.conversation_id == conv_id).first()

    @staticmethod
    def create_ticket(db: Session, ticket_schema: TicketCreate, user_id: int, detected_intent: str = None):
        # Verify if ticket already exists for this conversation
        existing = db.query(EscalationTicket).filter(EscalationTicket.conversation_id == ticket_schema.conversation_id).first()
        if existing:
            return existing

        ticket = EscalationTicket(
            conversation_id=ticket_schema.conversation_id,
            user_id=user_id,
            issue_summary=ticket_schema.issue_summary,
            detected_intent=detected_intent,
            priority=ticket_schema.priority,
            status="open"
        )
        
        # Mark conversation as escalated
        conv = db.query(Conversation).filter(Conversation.id == ticket_schema.conversation_id).first()
        if conv:
            conv.status = "escalated"
            
        db.add(ticket)
        db.commit()
        db.refresh(ticket)
        return ticket

    @staticmethod
    def update_ticket(db: Session, ticket_id: int, ticket_schema: TicketUpdate):
        ticket = db.query(EscalationTicket).filter(EscalationTicket.id == ticket_id).first()
        if not ticket:
            return None

        update_data = ticket_schema.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(ticket, key, value)
            
        # Update conversation status based on ticket status
        conv = db.query(Conversation).filter(Conversation.id == ticket.conversation_id).first()
        if conv:
            if ticket.status in ["resolved", "closed"]:
                conv.status = "resolved"
            elif ticket.status == "in_progress":
                conv.status = "escalated"
            elif ticket.status == "open":
                conv.status = "escalated"

        db.commit()
        db.refresh(ticket)
        return ticket
