import datetime
from sqlalchemy.orm import Session
from app.database.connection import engine, SessionLocal, Base
from app.models.user import User
from app.models.knowledge import KnowledgeBaseEntry
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.nlp import IntentPrediction
from app.models.feedback import Feedback
from app.models.ticket import EscalationTicket
from app.services.auth_service import get_password_hash

def seed_database():
    print("Seeding database...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # 1. Seed Users
        print("Seeding users...")
        admin = db.query(User).filter(User.username == "admin").first()
        if not admin:
            admin = User(
                username="admin",
                email="admin@chatbot.com",
                password_hash=get_password_hash("admin123"),
                role="admin"
            )
            db.add(admin)
            
        customer = db.query(User).filter(User.username == "customer").first()
        if not customer:
            customer = User(
                username="customer",
                email="customer@example.com",
                password_hash=get_password_hash("customer123"),
                role="customer"
            )
            db.add(customer)
            
        customer2 = db.query(User).filter(User.username == "jane_doe").first()
        if not customer2:
            customer2 = User(
                username="jane_doe",
                email="jane@example.com",
                password_hash=get_password_hash("customer123"),
                role="customer"
            )
            db.add(customer2)
            
        db.commit()
        
        # Fetch fresh IDs
        admin_id = db.query(User).filter(User.username == "admin").first().id
        cust_id = db.query(User).filter(User.username == "customer").first().id
        cust2_id = db.query(User).filter(User.username == "jane_doe").first().id
        
        # 2. Seed FAQ / Knowledge Base
        print("Seeding FAQ knowledge base...")
        faq_entries = [
            {
                "category": "Shipping & Delivery",
                "question": "How do I check my order status?",
                "answer": "You can track your order by asking our chatbot directly 'Where is my order?' and providing your Order ID, or by logging into your profile and viewing your purchases dashboard.",
                "keywords": "track order, status, package, shipment, carrier, tracking, delivery",
                "is_active": True
            },
            {
                "category": "Refunds & Returns",
                "question": "What is your return policy?",
                "answer": "We offer a 30-day return policy for all electronics. Items must be returned in their original packaging with all original accessories included. Return shipping is free.",
                "keywords": "return, refund, policy, return item, money back, exchange",
                "is_active": True
            },
            {
                "category": "Billing & Payments",
                "question": "Why did my payment fail?",
                "answer": "Payment failures are usually caused by bank security flags, incorrect CVV codes, or credit card limits. We also accept PayPal, Google Pay, and Apple Pay. Try selecting an alternative payment method.",
                "keywords": "payment failure, card declined, failed, check, transaction, decline, pay",
                "is_active": True
            },
            {
                "category": "Shipping & Delivery",
                "question": "How do I cancel my order?",
                "answer": "Orders can be cancelled prior to dispatch. You can request a cancellation by asking the chatbot 'Cancel my order' or by clicking the Cancel button on your purchases panel.",
                "keywords": "cancel order, cancel item, stop delivery, cancel transaction",
                "is_active": True
            },
            {
                "category": "Technical Support",
                "question": "Why is the website loading slowly?",
                "answer": "A slow loading experience is typically resolved by clearing browser cookies and cache. If you're on a mobile device, check for updates in the app store. Otherwise, please check your network connection.",
                "keywords": "website slow, bug, crash, loading, web app, error, cache, browser",
                "is_active": True
            },
            {
                "category": "Billing & Payments",
                "question": "Where can I download my invoice?",
                "answer": "A PDF copy of your invoice is emailed automatically upon successful checkout. You can also download it under 'Purchases' -> 'Order Details' in your customer profile.",
                "keywords": "invoice, receipt, billing, statement, payment detail, invoice copy, download",
                "is_active": True
            }
        ]
        
        for entry in faq_entries:
            exists = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.question == entry["question"]).first()
            if not exists:
                faq = KnowledgeBaseEntry(**entry)
                db.add(faq)
        db.commit()
        
        # 3. Seed Conversations and Predictions for rich Admin Analytics
        print("Seeding conversations and history...")
        # Check if conversation table is empty before seeding historical data
        has_convs = db.query(Conversation).first()
        if not has_convs:
            # Let's seed 5 conversation sessions with various dates and ratings
            dates = [
                datetime.datetime.utcnow() - datetime.timedelta(days=4),
                datetime.datetime.utcnow() - datetime.timedelta(days=3),
                datetime.datetime.utcnow() - datetime.timedelta(days=2),
                datetime.datetime.utcnow() - datetime.timedelta(days=1),
                datetime.datetime.utcnow()
            ]
            
            # Conversation 1: Resolved Greeting
            conv1 = Conversation(user_id=cust_id, title="Greeting & Product Specs", status="resolved", created_at=dates[0], updated_at=dates[0])
            db.add(conv1)
            db.flush()
            
            m1_cust = Message(conversation_id=conv1.id, sender="customer", content="hello there", created_at=dates[0] + datetime.timedelta(minutes=1))
            db.add(m1_cust)
            db.flush()
            pred1 = IntentPrediction(message_id=m1_cust.id, predicted_intent="greeting", confidence=0.98, entities={})
            db.add(pred1)
            
            m1_bot = Message(conversation_id=conv1.id, sender="bot", content="Hello! I'm your AI customer support assistant. How can I help you today?", created_at=dates[0] + datetime.timedelta(minutes=1, seconds=2))
            db.add(m1_bot)
            
            f1 = Feedback(conversation_id=conv1.id, rating=5, comment="Great quick reply", created_at=dates[0] + datetime.timedelta(minutes=5))
            db.add(f1)
            
            # Conversation 2: Order Status with Slot Filling
            conv2 = Conversation(user_id=cust2_id, title="Track ORD99011", status="resolved", created_at=dates[1], updated_at=dates[1])
            db.add(conv2)
            db.flush()
            
            m2_cust1 = Message(conversation_id=conv2.id, sender="customer", content="where is my order?", created_at=dates[1] + datetime.timedelta(minutes=1))
            db.add(m2_cust1)
            db.flush()
            pred2_1 = IntentPrediction(message_id=m2_cust1.id, predicted_intent="order_status", confidence=0.95, entities={})
            db.add(pred2_1)
            
            m2_bot1 = Message(conversation_id=conv2.id, sender="bot", content="I can definitely check your order status. Could you please provide your 8-digit Order ID (e.g., ORD12345)?", created_at=dates[1] + datetime.timedelta(minutes=1, seconds=2))
            db.add(m2_bot1)
            
            m2_cust2 = Message(conversation_id=conv2.id, sender="customer", content="ORD99011", created_at=dates[1] + datetime.timedelta(minutes=2))
            db.add(m2_cust2)
            db.flush()
            pred2_2 = IntentPrediction(message_id=m2_cust2.id, predicted_intent="order_status", confidence=0.60, entities={"order_id": "ORD99011"})
            db.add(pred2_2)
            
            m2_bot2 = Message(conversation_id=conv2.id, sender="bot", content="Thank you for providing your order ID. I've tracked order **ORD99011**. It is currently in transit and is scheduled for delivery on Wednesday, July 8th.", created_at=dates[1] + datetime.timedelta(minutes=2, seconds=2))
            db.add(m2_bot2)
            
            f2 = Feedback(conversation_id=conv2.id, rating=4, comment="Answered my question", created_at=dates[1] + datetime.timedelta(minutes=5))
            db.add(f2)
            
            # Conversation 3: Escalated chat
            conv3 = Conversation(user_id=cust_id, title="Billing Double Charge", status="escalated", created_at=dates[2], updated_at=dates[2])
            db.add(conv3)
            db.flush()
            
            m3_cust = Message(conversation_id=conv3.id, sender="customer", content="connect me to a human, I was double charged on my card", created_at=dates[2] + datetime.timedelta(minutes=1))
            db.add(m3_cust)
            db.flush()
            pred3 = IntentPrediction(message_id=m3_cust.id, predicted_intent="human_escalation", confidence=0.99, entities={"payment_type": "card", "issue_category": "billing"})
            db.add(pred3)
            
            m3_bot = Message(conversation_id=conv3.id, sender="bot", content="I'm connecting you to a human support agent. They will review our chat and respond shortly.", created_at=dates[2] + datetime.timedelta(minutes=1, seconds=2))
            db.add(m3_bot)
            
            ticket = EscalationTicket(
                conversation_id=conv3.id,
                user_id=cust_id,
                issue_summary="User requested escalation. Last query: 'connect me to a human, I was double charged on my card'",
                detected_intent="human_escalation",
                priority="high",
                status="open"
            )
            db.add(ticket)
            
            # Conversation 4: In progress escalated Chat
            conv4 = Conversation(user_id=cust2_id, title="Refund issues", status="escalated", created_at=dates[3], updated_at=dates[3])
            db.add(conv4)
            db.flush()
            
            m4_cust = Message(conversation_id=conv4.id, sender="customer", content="I want a refund for my broken charger", created_at=dates[3] + datetime.timedelta(minutes=1))
            db.add(m4_cust)
            db.flush()
            pred4 = IntentPrediction(message_id=m4_cust.id, predicted_intent="refund_request", confidence=0.88, entities={"product": "charger", "issue_category": "refund"})
            db.add(pred4)
            
            m4_bot = Message(conversation_id=conv4.id, sender="bot", content="I'm happy to help process a refund. What is the Order ID (e.g., ORD12345) you would like refunded?", created_at=dates[3] + datetime.timedelta(minutes=1, seconds=1))
            db.add(m4_bot)
            
            m4_cust2 = Message(conversation_id=conv4.id, sender="customer", content="I don't have an order id, please just transfer me to support", created_at=dates[3] + datetime.timedelta(minutes=2))
            db.add(m4_cust2)
            db.flush()
            pred4_2 = IntentPrediction(message_id=m4_cust2.id, predicted_intent="human_escalation", confidence=0.96, entities={})
            db.add(pred4_2)
            
            m4_bot2 = Message(conversation_id=conv4.id, sender="bot", content="I'm connecting you to a human support agent. They will review our chat and respond shortly.", created_at=dates[3] + datetime.timedelta(minutes=2, seconds=2))
            db.add(m4_bot2)
            
            ticket2 = EscalationTicket(
                conversation_id=conv4.id,
                user_id=cust2_id,
                issue_summary="User requested escalation. Last query: 'I don't have an order id, please just transfer me to support'",
                detected_intent="human_escalation",
                priority="medium",
                status="in_progress",
                assigned_agent_id=admin_id
            )
            db.add(ticket2)
            
            # Agent sends message
            m4_agent = Message(conversation_id=conv4.id, sender="agent", content="Hello Jane, I'm taking over this ticket. I can check your account using your email address. Is it jane@example.com?", created_at=dates[3] + datetime.timedelta(minutes=3))
            db.add(m4_agent)
            
            # Conversation 5: Mid confidence FAQ match
            conv5 = Conversation(user_id=cust_id, title="Return details FAQ", status="resolved", created_at=dates[4], updated_at=dates[4])
            db.add(conv5)
            db.flush()
            
            m5_cust = Message(conversation_id=conv5.id, sender="customer", content="How does the return process work?", created_at=dates[4] + datetime.timedelta(minutes=1))
            db.add(m5_cust)
            db.flush()
            pred5 = IntentPrediction(message_id=m5_cust.id, predicted_intent="return_request", confidence=0.55, entities={})
            db.add(pred5)
            
            m5_bot = Message(conversation_id=conv5.id, sender="bot", content="Here is what I found in our FAQ:\n\n**What is your return policy?**\nWe offer a 30-day return policy for all electronics. Items must be returned in their original packaging with all original accessories included. Return shipping is free.\n\n*Was this answer helpful?*", created_at=dates[4] + datetime.timedelta(minutes=1, seconds=2))
            db.add(m5_bot)
            
            f5 = Feedback(conversation_id=conv5.id, rating=4, comment="Clear FAQ info", created_at=dates[4] + datetime.timedelta(minutes=3))
            db.add(f5)

        db.commit()
        print("Database seeded successfully with users, FAQs, and mock analytics records!")
        
    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
