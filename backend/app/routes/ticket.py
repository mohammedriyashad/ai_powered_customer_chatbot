from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database.connection import get_db
from app.schemas.ticket import TicketCreate, TicketUpdate, TicketResponse
from app.services.ticket_service import TicketService
from app.services.auth_service import get_current_user, get_current_admin
from app.models.user import User

router = APIRouter(prefix="/tickets", tags=["Escalation Tickets"])

@router.post("", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket(
    payload: TicketCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Customers can create a ticket for their own conversation
    return TicketService.create_ticket(db, payload, current_user.id)

@router.get("", response_model=List[TicketResponse])
def get_tickets(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    return TicketService.get_all_tickets(db)

@router.put("/{id}", response_model=TicketResponse)
def update_ticket(
    id: int,
    payload: TicketUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    ticket = TicketService.update_ticket(db, id, payload)
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket
