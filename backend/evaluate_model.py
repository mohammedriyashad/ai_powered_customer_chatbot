import os
import json
import joblib
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

def evaluate():
    print("Starting evaluation process...")
    
    # Check that required files exist
    model_path = os.path.join("models", "intent_classifier.joblib")
    vectorizer_path = os.path.join("models", "tfidf_vectorizer.joblib")
    le_path = os.path.join("models", "label_encoder.joblib")
    split_data_path = os.path.join("models", "split_data.json")
    
    if not all(os.path.exists(p) for p in [model_path, vectorizer_path, le_path, split_data_path]):
        raise FileNotFoundError("Model files or split data missing. Run train_model.py first.")
        
    # Load model artifacts
    model = joblib.load(model_path)
    vectorizer = joblib.load(vectorizer_path)
    label_encoder = joblib.load(le_path)
    
    # Load split test data
    with open(split_data_path, "r") as f:
        split_data = json.load(f)
        
    X_test = split_data["X_test"]
    y_test = np.array(split_data["y_test"])
    
    # Transform test set
    X_test_vectorized = vectorizer.transform(X_test)
    
    # Predict
    preds = model.predict(X_test_vectorized)
    
    # Compute overall metrics
    accuracy = accuracy_score(y_test, preds)
    precision, recall, f1, _ = precision_recall_fscore_support(y_test, preds, average="weighted")
    macro_precision, macro_recall, macro_f1, _ = precision_recall_fscore_support(y_test, preds, average="macro")
    
    # Compute per-class metrics
    classes = label_encoder.classes_
    per_class_p, per_class_r, per_class_f, per_class_s = precision_recall_fscore_support(y_test, preds, labels=range(len(classes)))
    
    intent_metrics = {}
    for idx, class_name in enumerate(classes):
        intent_metrics[class_name] = {
            "precision": float(per_class_p[idx]),
            "recall": float(per_class_r[idx]),
            "f1_score": float(per_class_f[idx]),
            "support": int(per_class_s[idx])
        }
        
    # Compute Confusion Matrix
    cm = confusion_matrix(y_test, preds)
    
    # Save evaluation results
    eval_results = {
        "accuracy": float(accuracy),
        "precision": float(precision),
        "recall": float(recall),
        "f1_score": float(f1),
        "macro_precision": float(macro_precision),
        "macro_recall": float(macro_recall),
        "macro_f1": float(macro_f1),
        "intent_metrics": intent_metrics,
        "confusion_matrix": {
            "labels": classes.tolist(),
            "matrix": cm.tolist()
        }
    }
    
    eval_results_path = os.path.join("models", "evaluation_results.json")
    with open(eval_results_path, "w") as f:
        json.dump(eval_results, f, indent=2)
        
    print("\n--- Evaluation Summary ---")
    print(f"Accuracy:  {accuracy:.4f}")
    print(f"Precision (Weighted): {precision:.4f}")
    print(f"Recall (Weighted):    {recall:.4f}")
    print(f"F1-Score (Weighted):  {f1:.4f}")
    print(f"Saved evaluation results to {eval_results_path}")

if __name__ == "__main__":
    evaluate()
