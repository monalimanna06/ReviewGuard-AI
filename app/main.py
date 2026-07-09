from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from pydantic import BaseModel

from src.predict import predict_review

app = FastAPI(title="ReviewGuard AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ReviewRequest(BaseModel):
    review: str

@app.get("/")
def home():
    return {"message": "Welcome to ReviewGuard AI"}

@app.post("/predict")
def predict(data: ReviewRequest):
    prediction, confidence = predict_review(data.review)

    return {
    "prediction": prediction,
    "confidence": confidence,
    "model": "Logistic Regression",
    "status": "Success"
}