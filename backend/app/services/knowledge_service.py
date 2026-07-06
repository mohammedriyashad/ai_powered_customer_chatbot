from sqlalchemy.orm import Session
from app.models.knowledge import KnowledgeBaseEntry
from app.schemas.knowledge import KnowledgeBaseCreate, KnowledgeBaseUpdate
from sklearn.feature_extraction.text import TfidfVectorizer
from app.nlp.preprocessor import preprocess_text
import numpy as np

class KnowledgeService:
    @staticmethod
    def get_all_entries(db: Session, active_only: bool = False):
        query = db.query(KnowledgeBaseEntry)
        if active_only:
            query = query.filter(KnowledgeBaseEntry.is_active == True)
        return query.all()

    @staticmethod
    def get_entry_by_id(db: Session, entry_id: int):
        return db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.id == entry_id).first()

    @staticmethod
    def create_entry(db: Session, entry_schema: KnowledgeBaseCreate):
        entry = KnowledgeBaseEntry(
            category=entry_schema.category,
            question=entry_schema.question,
            answer=entry_schema.answer,
            keywords=entry_schema.keywords,
            is_active=entry_schema.is_active
        )
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry

    @staticmethod
    def update_entry(db: Session, entry_id: int, entry_schema: KnowledgeBaseUpdate):
        entry = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.id == entry_id).first()
        if not entry:
            return None
            
        update_data = entry_schema.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(entry, key, value)
            
        db.commit()
        db.refresh(entry)
        return entry

    @staticmethod
    def delete_entry(db: Session, entry_id: int) -> bool:
        entry = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.id == entry_id).first()
        if not entry:
            return False
        db.delete(entry)
        db.commit()
        return True

    @staticmethod
    def search_faq(db: Session, user_query: str, threshold: float = 0.3) -> tuple[KnowledgeBaseEntry | None, float]:
        """
        Uses semantic similarity (TF-IDF + Cosine Similarity) to find the best active FAQ.
        Falls back to keyword overlapping if tf-idf returns zero vectors.
        """
        faqs = db.query(KnowledgeBaseEntry).filter(KnowledgeBaseEntry.is_active == True).all()
        if not faqs:
            return None, 0.0
            
        cleaned_query = preprocess_text(user_query)
        if not cleaned_query:
            return None, 0.0
            
        # 1. Compile questions
        questions = [faq.question for faq in faqs]
        cleaned_questions = [preprocess_text(q) for q in questions]
        
        # Add user query to vectorization list
        corpus = cleaned_questions + [cleaned_query]
        
        try:
            vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
            tfidf_matrix = vectorizer.fit_transform(corpus)
            
            # FAQ vectors are index 0 to len(faqs) - 1
            faq_vectors = tfidf_matrix[:-1]
            # Query vector is the last index
            query_vector = tfidf_matrix[-1]
            
            # Calculate cosine similarities
            # Cosine similarity = (A . B) / (||A|| * ||B||)
            # Since TfidfVectorizer outputs normalized vectors, dot product equals cosine similarity!
            similarities = (faq_vectors * query_vector.T).toarray().flatten()
            
            best_idx = np.argmax(similarities)
            score = float(similarities[best_idx])
            
            if score >= threshold:
                return faqs[best_idx], score
        except Exception as e:
            print(f"Error in FAQ semantic search: {e}")
            
        # 2. Keyword fallback match
        # Split user query into keywords
        query_words = set(cleaned_query.split())
        best_overlap = 0
        best_faq = None
        
        for faq in faqs:
            faq_keywords = set(preprocess_text(faq.keywords).split())
            faq_question_words = set(preprocess_text(faq.question).split())
            combined_faq_words = faq_keywords.union(faq_question_words)
            
            overlap = len(query_words.intersection(combined_faq_words))
            if overlap > best_overlap:
                best_overlap = overlap
                best_faq = faq
                
        if best_faq and best_overlap > 0:
            # Normalize keyword overlap score
            score = best_overlap / max(len(query_words), 1)
            if score >= 0.2:
                return best_faq, score
                
        return None, 0.0
