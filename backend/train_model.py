import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

from app.nlp.preprocessor import preprocess_text

def train():
    print("Starting training process...")
    
    # Load dataset
    data_path = os.path.join("data", "intents.json")
    if not os.path.exists(data_path):
        raise FileNotFoundError(f"Dataset not found at {data_path}")
        
    with open(data_path, "r") as f:
        dataset = json.load(f)
        
    # Prepare data arrays
    queries = []
    labels = []
    
    for intent_data in dataset["intents"]:
        intent_name = intent_data["intent"]
        for query in intent_data["queries"]:
            queries.append(query)
            labels.append(intent_name)
            
    print(f"Loaded {len(queries)} examples across {len(set(labels))} intents.")
    
    # Preprocess text
    print("Preprocessing queries...")
    cleaned_queries = [preprocess_text(q) for q in queries]
    
    # Encode labels
    label_encoder = LabelEncoder()
    encoded_labels = label_encoder.fit_transform(labels)
    
    # Stratified splits (70% train, 15% val, 15% test)
    # First: 70/30 split
    X_train, X_temp, y_train, y_temp = train_test_split(
        cleaned_queries, 
        encoded_labels, 
        test_size=0.30, 
        random_state=42, 
        stratify=encoded_labels
    )
    
    # Second: 50/50 on temp (each gets 15% of total)
    X_val, X_test, y_val, y_test = train_test_split(
        X_temp, 
        y_temp, 
        test_size=0.50, 
        random_state=42, 
        stratify=y_temp
    )
    
    print(f"Splits sizes - Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")
    
    # Vectorizer
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
    X_train_vectorized = vectorizer.fit_transform(X_train)
    X_val_vectorized = vectorizer.transform(X_val)
    X_test_vectorized = vectorizer.transform(X_test)
    
    # Train Logistic Regression model
    # C=5.0 gives slightly higher regularization penalty control for small dataset
    model = LogisticRegression(C=5.0, class_weight="balanced", solver="liblinear", random_state=42)
    model.fit(X_train_vectorized, y_train)
    
    # Evaluate on validation set
    val_preds = model.predict(X_val_vectorized)
    val_acc = accuracy_score(y_val, val_preds)
    print(f"Validation Accuracy: {val_acc:.4f}")
    
    # Save the artifacts
    os.makedirs("models", exist_ok=True)
    joblib.dump(model, os.path.join("models", "intent_classifier.joblib"))
    joblib.dump(vectorizer, os.path.join("models", "tfidf_vectorizer.joblib"))
    joblib.dump(label_encoder, os.path.join("models", "label_encoder.joblib"))
    
    # Save test dataset and splits for the evaluation script
    test_data = {
        "X_train": X_train,
        "y_train": y_train.tolist(),
        "X_test": X_test,
        "y_test": y_test.tolist()
    }
    with open(os.path.join("models", "split_data.json"), "w") as f:
        json.dump(test_data, f)
        
    print("Model trained and files saved successfully under backend/models/!")

if __name__ == "__main__":
    train()
