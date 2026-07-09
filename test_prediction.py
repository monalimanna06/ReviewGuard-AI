from src.predict import predict_review

review = input("Enter a review: ")

prediction, confidence = predict_review(review)

print("\nPrediction :", prediction)
print("Confidence :", confidence, "%")