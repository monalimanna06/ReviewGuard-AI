import os
import joblib
from src.preprocessing import clean_text

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

model = joblib.load(os.path.join(BASE_DIR, "models", "fake_review_model.pkl"))
tfidf = joblib.load(os.path.join(BASE_DIR, "models", "tfidf_vectorizer.pkl"))
def predict_review(review):
    # Clean the review
    cleaned_review = clean_text(review)

    # Convert review into TF-IDF features
    review_vector = tfidf.transform([cleaned_review])

    # Predict the class
    prediction = model.predict(review_vector)[0]

    # Get confidence score
    probabilities = model.predict_proba(review_vector)[0]
    confidence = max(probabilities) * 100

    # Convert labels into readable text
    if prediction == "CG":
        prediction = "Fake Review"
    else:
        prediction = "Original Review"

    return prediction, round(confidence, 2)