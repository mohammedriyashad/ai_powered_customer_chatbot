import os
import joblib
import numpy as np
from app.nlp.preprocessor import preprocess_text
from app.nlp.ner import extract_entities

# Paths to models
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODELS_DIR = os.path.join(BASE_DIR, "models")

class NLPService:
    def __init__(self):
        self.model = None
        self.vectorizer = None
        self.label_encoder = None
        self.load_models()

    def load_models(self):
        try:
            model_path = os.path.join(MODELS_DIR, "intent_classifier.joblib")
            vect_path = os.path.join(MODELS_DIR, "tfidf_vectorizer.joblib")
            le_path = os.path.join(MODELS_DIR, "label_encoder.joblib")
            
            if os.path.exists(model_path) and os.path.exists(vect_path) and os.path.exists(le_path):
                self.model = joblib.load(model_path)
                self.vectorizer = joblib.load(vect_path)
                self.label_encoder = joblib.load(le_path)
                print("NLP Models loaded successfully in NLPService.")
            else:
                print("NLP Model files missing. Chatbot will run with fallback default intent.")
        except Exception as e:
            print(f"Error loading NLP Models: {e}")

    def predict_intent(self, text: str):
        """
        Preprocesses text, runs intent classification, and returns (intent, confidence).
        Falls back to 'human_escalation' or default if models are not loaded.
        """
        # If model is not loaded, fallback
        if self.model is None or self.vectorizer is None or self.label_encoder is None:
            return "human_escalation", 0.30
            
        cleaned_text = preprocess_text(text)
        if not cleaned_text:
            return "greeting", 0.90
            
        # Vectorize
        vectorized = self.vectorizer.transform([cleaned_text])
        
        # Predict Probabilities
        probs = self.model.predict_proba(vectorized)[0]
        max_idx = np.argmax(probs)
        confidence = float(probs[max_idx])
        predicted_class_id = self.model.classes_[max_idx]
        intent = self.label_encoder.inverse_transform([predicted_class_id])[0]
        
        return intent, confidence

    def analyze_message(self, text: str) -> dict:
        """
        Full NLP analysis: preprocess, predict intent, and extract entities.
        """
        intent, confidence = self.predict_intent(text)
        entities = extract_entities(text)
        
        return {
            "intent": intent,
            "confidence": confidence,
            "entities": entities
        }

# Global singleton instance
nlp_service = NLPService()
