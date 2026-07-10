# 🛡️ ReviewGuard AI

ReviewGuard AI is a full-stack machine learning application that detects fake and authentic product reviews using Natural Language Processing (NLP).

The application combines a Logistic Regression classifier with TF-IDF vectorization and exposes predictions through a FastAPI backend with a modern React frontend.

---

## ✨ Features

- Detect fake and authentic reviews
- TF-IDF text vectorization
- Logistic Regression classifier
- FastAPI REST API
- Interactive React frontend
- Confidence score for every prediction
- Model comparison (Naive Bayes & Random Forest)
- Modular Python project structure

---

## 🛠️ Tech Stack

### Machine Learning
- Python
- Scikit-learn
- Pandas
- NumPy
- NLTK

### Backend
- FastAPI
- Uvicorn

### Frontend
- React
- Vite

### Tools
- VS Code
- Git
- GitHub

---

## 📂 Project Structure

```text
ReviewGuard-AI/
│
├── app/
├── data/
├── docs/
├── models/
├── notebooks/
├── src/
├── tests/
├── README.md
├── requirements.txt
└── test_prediction.py
```

---

## 🚀 Installation

Clone the repository

```bash
git clone <repository-url>
```

Install dependencies

```bash
pip install -r requirements.txt
```

Run FastAPI

```bash
uvicorn app.main:app --reload
```

Open

```
http://127.0.0.1:8000/docs
```

---

## 📊 Model Performance

| Model | Accuracy |
|--------|---------:|
| Logistic Regression | 88% |
| Naive Bayes | 85% |
| Random Forest | 86% |

---

## 🔮 Future Improvements

- Explainable AI (XAI)
- Trust Score
- Suspicious keyword highlighting
- Dashboard & Analytics
- User Authentication
- Docker support
- Cloud Deployment

---

## 👩‍💻 Author

Monali <3