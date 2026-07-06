import re
import spacy

try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    import subprocess
    import sys
    subprocess.run([sys.executable, "-m", "spacy", "download", "en_core_web_sm"])
    nlp = spacy.load("en_core_web_sm")

# Compiled Regexes
ORDER_ID_REGEX = re.compile(r"\bORD[-]?\d{5,8}\b", re.IGNORECASE)
EMAIL_REGEX = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b")
PHONE_REGEX = re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b")

# Keyword lists for entity mapping
PRODUCT_KEYWORDS = [
    "laptop", "notebook", "macbook", "phone", "iphone", "samsung", 
    "headphones", "earbuds", "watch", "smartwatch", "keyboard", 
    "mouse", "monitor", "display", "charger", "adapter", "tablet", 
    "ipad", "camera", "speaker", "router", "cable"
]

PAYMENT_KEYWORDS = [
    "credit card", "debit card", "visa", "mastercard", "paypal", 
    "stripe", "apple pay", "google pay", "net banking", "wire transfer", 
    "card", "amex", "discover", "cash"
]

ISSUE_KEYWORDS = {
    "billing": ["bill", "charge", "fee", "cost", "invoice", "overcharge", "pricing"],
    "delivery": ["delivery", "delay", "shipping", "shipped", "carrier", "late", "arrive", "lost"],
    "refund": ["refund", "reimbursement", "chargeback", "money back"],
    "account": ["login", "password", "username", "account", "profile", "access", "lockout"],
    "technical": ["crash", "bug", "broken", "loading", "slow", "error", "website", "app"]
}

def extract_entities(text: str) -> dict:
    """
    Extracts named entities such as Order ID, Email, Phone, Dates, Products,
    Payment types, and Category classifications using regex and spaCy.
    """
    entities = {
        "order_id": None,
        "email": None,
        "phone": None,
        "date": None,
        "product": None,
        "payment_type": None,
        "issue_category": None
    }
    
    if not text:
        return entities
        
    # 1. Regex Extraction
    order_match = ORDER_ID_REGEX.search(text)
    if order_match:
        entities["order_id"] = order_match.group(0).upper()
        
    email_match = EMAIL_REGEX.search(text)
    if email_match:
        entities["email"] = email_match.group(0).lower()
        
    phone_match = PHONE_REGEX.search(text)
    if phone_match:
        entities["phone"] = phone_match.group(0)
        
    # 2. spaCy Named Entities (primarily for DATE)
    doc = nlp(text)
    dates = []
    for ent in doc.ents:
        if ent.label_ in ["DATE", "TIME"]:
            dates.append(ent.text)
    if dates:
        entities["date"] = ", ".join(dates)
        
    # 3. Product & Payment keyword matching (on lowercased text)
    text_lower = text.lower()
    
    found_products = [prod for prod in PRODUCT_KEYWORDS if re.search(r"\b" + re.escape(prod) + r"\b", text_lower)]
    if found_products:
        entities["product"] = found_products[0]
        
    found_payments = [pay for pay in PAYMENT_KEYWORDS if re.search(r"\b" + re.escape(pay) + r"\b", text_lower)]
    if found_payments:
        entities["payment_type"] = found_payments[0]
        
    # 4. Issue Category Mapping
    for category, terms in ISSUE_KEYWORDS.items():
        if any(re.search(r"\b" + re.escape(term) + r"\b", text_lower) for term in terms):
            entities["issue_category"] = category
            break
            
    return entities
