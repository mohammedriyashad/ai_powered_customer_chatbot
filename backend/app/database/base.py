# Import all the models, so that Base has them before being
# imported by Alembic or database initialization scripts.
from app.database.connection import Base
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.nlp import IntentPrediction
from app.models.knowledge import KnowledgeBaseEntry
from app.models.ticket import EscalationTicket
from app.models.feedback import Feedback
