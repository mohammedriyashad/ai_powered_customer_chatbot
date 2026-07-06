import datetime
from sqlalchemy.orm import Session
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.nlp import IntentPrediction
from app.services.nlp_service import nlp_service
from app.services.knowledge_service import KnowledgeService
from app.services.ticket_service import TicketService
from app.schemas.ticket import TicketCreate

class ChatService:
    @staticmethod
    def get_user_conversations(db: Session, user_id: int):
        return db.query(Conversation).filter(Conversation.user_id == user_id).order_by(Conversation.updated_at.desc()).all()

    @staticmethod
    def get_conversation_by_id(db: Session, conv_id: int, user_id: int):
        return db.query(Conversation).filter(Conversation.id == conv_id, Conversation.user_id == user_id).first()

    @staticmethod
    def create_conversation(db: Session, user_id: int, title: str = "New Chat"):
        conv = Conversation(user_id=user_id, title=title, status="active", context_metadata={})
        db.add(conv)
        db.commit()
        db.refresh(conv)
        return conv

    @staticmethod
    def delete_conversation(db: Session, conv_id: int, user_id: int) -> bool:
        conv = db.query(Conversation).filter(Conversation.id == conv_id, Conversation.user_id == user_id).first()
        if not conv:
            return False
        db.delete(conv)
        db.commit()
        return True

    @classmethod
    def process_customer_message(db_cls, db: Session, conv_id: int, user_id: int, content: str):
        # 1. Fetch conversation
        conv = db.query(Conversation).filter(Conversation.id == conv_id, Conversation.user_id == user_id).first()
        if not conv:
            return None
            
        # Update updated_at timestamp
        conv.updated_at = datetime.datetime.utcnow()
        
        # 2. Save customer message to DB
        customer_msg = Message(conversation_id=conv.id, sender="customer", content=content)
        db.add(customer_msg)
        db.flush()  # gets customer_msg.id
        
        # If conversation is already escalated (active ticket in progress),
        # bot does not auto-reply; message goes to the ticket stream.
        if conv.status == "escalated":
            db.commit()
            return customer_msg

        # 3. Run NLP Analysis
        nlp_res = nlp_service.analyze_message(content)
        intent = nlp_res["intent"]
        confidence = nlp_res["confidence"]
        entities = nlp_res["entities"]
        
        # Save Intent Prediction details
        intent_pred = IntentPrediction(
            message_id=customer_msg.id,
            predicted_intent=intent,
            confidence=confidence,
            entities=entities
        )
        db.add(intent_pred)
        
        # 4. Context Extraction & Multi-turn slot filling
        context = dict(conv.context_metadata or {})
        
        # Merge newly extracted entities into conversation context
        for key, val in entities.items():
            if val is not None:
                context[key] = val
                
        # 5. Check if we were waiting for an Order ID (Context Slot-filling)
        last_intent = context.get("last_intent")
        pending_slots = context.get("pending_slots", [])
        
        order_id = context.get("order_id")
        
        # 6. Generate Response based on NLP and context
        bot_response_text = ""
        is_escalated = False
        
        # If user explicitly asked for human agent
        if intent == "human_escalation":
            bot_response_text = "I'm connecting you to a human support agent. They will review our chat and respond shortly."
            is_escalated = True
            
        # Slot-filling check: if we were waiting for order_id and we just got it
        elif last_intent in ["order_status", "order_cancellation", "refund_request"] and "order_id" in pending_slots and order_id:
            # Resolve the slot
            pending_slots.remove("order_id")
            context["pending_slots"] = pending_slots
            
            if last_intent == "order_status":
                bot_response_text = f"Thank you for providing your order ID. I've tracked order **{order_id}**. It is currently in transit and is scheduled for delivery on Wednesday, July 8th."
            elif last_intent == "order_cancellation":
                bot_response_text = f"Perfect. I have processed the cancellation request for order **{order_id}**. A confirmation email has been sent, and your refund will be credited back in 3-5 business days."
            elif last_intent == "refund_request":
                bot_response_text = f"Thank you. I have verified order **{order_id}**. Your refund request has been approved, and the amount will reflect on your original payment method shortly."
                
            # Clear context intent since it is resolved
            context["last_intent"] = None
            
        else:
            # Normal Confidence thresholds
            if confidence >= 0.70:
                # High confidence intents
                if intent == "greeting":
                    bot_response_text = "Hello! I'm your AI customer support assistant. How can I help you today?"
                elif intent == "goodbye":
                    bot_response_text = "Goodbye! Please let me know if you need anything else. Have a wonderful day!"
                elif intent == "order_status":
                    if order_id:
                        bot_response_text = f"I've tracked order **{order_id}**. It is currently in transit and is scheduled for delivery on Wednesday, July 8th."
                    else:
                        bot_response_text = "I can definitely check your order status. Could you please provide your 8-digit Order ID (e.g., ORD12345)?"
                        context["last_intent"] = "order_status"
                        context["pending_slots"] = ["order_id"]
                elif intent == "order_cancellation":
                    if order_id:
                        bot_response_text = f"I have processed the cancellation request for order **{order_id}**. A confirmation email has been sent."
                    else:
                        bot_response_text = "I can cancel your order for you. Could you please provide the Order ID (e.g., ORD12345)?"
                        context["last_intent"] = "order_cancellation"
                        context["pending_slots"] = ["order_id"]
                elif intent == "refund_request":
                    if order_id:
                        bot_response_text = f"I've verified order **{order_id}**. The refund has been initiated and will reach your account in 3-5 days."
                    else:
                        bot_response_text = "I'm happy to help process a refund. What is the Order ID (e.g., ORD12345) you would like refunded?"
                        context["last_intent"] = "refund_request"
                        context["pending_slots"] = ["order_id"]
                elif intent == "product_information":
                    # Try FAQ query first
                    faq_match, faq_score = KnowledgeService.search_faq(db, content, threshold=0.3)
                    if faq_match:
                        bot_response_text = faq_match.answer
                    else:
                        bot_response_text = "We offer a wide variety of electronics including laptops, smartphones, and noise-cancelling headphones. All products come with a 1-year hardware warranty and 30-day return policy."
                elif intent == "billing_issue":
                    bot_response_text = "I understand you have a billing issue. Please check your account dashboard invoices section or share your order ID so I can investigate the charges."
                elif intent == "payment_failure":
                    bot_response_text = "I'm sorry your payment failed. Standard credit/debit card transactions can fail due to bank locks. We also accept PayPal and Apple Pay. Would you like to try one of those?"
                elif intent == "return_request":
                    bot_response_text = "To return a product, please log in, navigate to 'Purchases', select your order, and click 'Initiate Return' to generate a free prepaid shipping label."
                elif intent == "delivery_delay":
                    bot_response_text = "I sincerely apologize for the delay. Shipping carriers occasionally experience traffic backlogs. Please provide your order ID so I can locate the package."
                elif intent == "change_delivery_address":
                    bot_response_text = "To change your delivery address, please provide your Order ID and the new street address. Note that address changes are only possible before the order is dispatched."
                elif intent == "account_issue":
                    bot_response_text = "For security reasons, email and profile updates must be completed in the 'Settings' section. If your account is locked, please submit a recovery request."
                elif intent == "password_reset":
                    bot_response_text = "You can reset your password by clicking 'Forgot Password' on the login screen. We will email you a secure link to create a new password."
                elif intent == "technical_support":
                    bot_response_text = "I'm sorry you're facing technical glitches on our website. Please try clearing your browser cookies and reloading. If you are on our mobile app, check if there's an update available."
                elif intent == "complaint":
                    bot_response_text = "I apologize for the bad experience. We take customer complaints very seriously. I've logged your concern, and I can connect you to a manager if you'd like."
                else:
                    bot_response_text = "I understand you need assistance. Could you please provide more details so I can look up the correct information?"
                    
            elif confidence >= 0.40:
                # Medium confidence: search knowledge base
                faq_match, faq_score = KnowledgeService.search_faq(db, content, threshold=0.35)
                if faq_match:
                    bot_response_text = f"Here is what I found in our FAQ:\n\n**{faq_match.question}**\n{faq_match.answer}\n\n*Was this answer helpful?*"
                else:
                    # Clarify
                    bot_response_text = f"It sounds like you might be asking about '{intent.replace('_', ' ')}'. Could you please verify or rephrase your question?"
                    context["last_intent"] = intent
            else:
                # Low confidence
                bot_response_text = "I apologize, but I am not sure how to assist with that. Would you like me to connect you to a live support agent?"
                context["last_intent"] = "clarification_needed"
                
        # 7. Create Escalation ticket if triggered
        if is_escalated:
            TicketService.create_ticket(
                db, 
                TicketCreate(
                    conversation_id=conv.id, 
                    issue_summary=f"User requested escalation. Last query: '{content}'", 
                    priority="high"
                ),
                user_id=user_id,
                detected_intent=intent
            )
            conv.status = "escalated"
            
        # Save updated context
        conv.context_metadata = context
        
        # Save bot response message
        bot_msg = Message(conversation_id=conv.id, sender="bot", content=bot_response_text)
        db.add(bot_msg)
        
        db.commit()
        db.refresh(bot_msg)
        return bot_msg
