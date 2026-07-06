import spacy
import re

try:
    nlp = spacy.load("en_core_web_sm", disable=["parser", "ner"])
except OSError:
    # Fallback if the model is not found, although it should be installed
    import subprocess
    import sys
    subprocess.run([sys.executable, "-m", "spacy", "download", "en_core_web_sm"])
    nlp = spacy.load("en_core_web_sm", disable=["parser", "ner"])

def preprocess_text(text: str) -> str:
    """
    Cleans, lowercases, tokenizes, and lemmatizes the input text.
    Keeps email, phone patterns, and hyphenated order IDs intact.
    Does NOT remove stop words aggressively to protect phrase context.
    """
    if not text:
        return ""
    
    # Lowercase
    text = text.lower().strip()
    
    # Basic punctuation cleaning (retain alphanumeric, spaces, hyphens, and email chars)
    text = re.sub(r"[^\w\s\-\@\.]", "", text)
    
    # Process using spaCy
    doc = nlp(text)
    
    # Extract lemmatized tokens (skipping whitespace and punctuation)
    lemmas = []
    for token in doc:
        if token.is_space or token.is_punct:
            continue
        lemmas.append(token.lemma_)
        
    return " ".join(lemmas)
