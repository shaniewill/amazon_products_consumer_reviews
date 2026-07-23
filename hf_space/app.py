import os

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from transformers import pipeline


MODEL_ID = os.getenv("HF_MODEL_ID", "").strip()
HF_TOKEN = os.getenv("HF_TOKEN")

if not MODEL_ID:
    raise RuntimeError("HF_MODEL_ID is not configured")

sentiment_model = pipeline(
    task="text-classification",
    model=MODEL_ID,
    tokenizer=MODEL_ID,
    token=HF_TOKEN,
    device=-1
)

app = FastAPI(
    title="Amazon Review Sentiment Model",
    version="1.0.0"
)


class ReviewInput(BaseModel):
    review: str = Field(min_length=1)


class SentimentOutput(BaseModel):
    sentiment: str
    confidence: float


@app.get("/")
def home():
    return {
        "message": "Sentiment model service is running",
        "model": MODEL_ID
    }


@app.post("/predict", response_model=SentimentOutput)
def predict(data: ReviewInput):
    try:
        result = sentiment_model(
            data.review,
            truncation=True,
            max_length=256,
            return_token_type_ids=False
        )[0]
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Model inference failed"
        ) from exc

    return {
        "sentiment": result["label"].lower(),
        "confidence": round(float(result["score"]), 4)
    }
