from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from api.predictor import (
    SentimentServiceError,
    get_categories,
    get_category_details,
    predict_sentiment
)
from api.schemas import ReviewInput, SentimentOutput


app = FastAPI(
    title="Amazon Product Review API",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/")
def home():
    return {
        "message": "Amazon Product Review API is running"
    }


@app.post(
    "/predict-sentiment",
    response_model=SentimentOutput
)
def sentiment_endpoint(data: ReviewInput):
    try:
        return predict_sentiment(data.review)
    except SentimentServiceError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc)
        ) from exc


@app.get("/categories")
def categories_endpoint():
    return {
        "categories": get_categories()
    }


@app.get("/category/{category_name}")
def category_endpoint(category_name: str):
    result = get_category_details(category_name)

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )

    return result
