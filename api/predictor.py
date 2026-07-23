import json
import os
from pathlib import Path

import pandas as pd
import requests
from dotenv import load_dotenv


load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

PRODUCTS_PATH = BASE_DIR / "data" / "outputs" / "product_summary.csv"
CLUSTERS_PATH = BASE_DIR / "data" / "outputs" / "clustering_results.csv"
ARTICLES_PATH = BASE_DIR / "data" / "outputs" / "category_articles.json"

HF_INFERENCE_URL = os.getenv("HF_INFERENCE_URL", "").strip()
HF_TOKEN = os.getenv("HF_TOKEN")
HF_INFERENCE_TIMEOUT = float(os.getenv("HF_INFERENCE_TIMEOUT", "90"))


# Load processed data
df_products = pd.read_csv(PRODUCTS_PATH)
df_clusters = pd.read_csv(CLUSTERS_PATH)

with open(ARTICLES_PATH, "r", encoding="utf-8") as file:
    category_articles = json.load(file)


class SentimentServiceError(RuntimeError):
    """Raised when the remote sentiment service cannot return a prediction."""


def predict_sentiment(review: str) -> dict:
    if not HF_INFERENCE_URL:
        raise SentimentServiceError(
            "HF_INFERENCE_URL is not configured"
        )

    headers = {}
    if HF_TOKEN:
        headers["Authorization"] = f"Bearer {HF_TOKEN}"

    try:
        response = requests.post(
            HF_INFERENCE_URL,
            json={"review": review},
            headers=headers,
            timeout=HF_INFERENCE_TIMEOUT
        )
        response.raise_for_status()
        result = response.json()
    except (requests.RequestException, ValueError) as exc:
        raise SentimentServiceError(
            "Sentiment service is unavailable"
        ) from exc

    if "sentiment" not in result or "confidence" not in result:
        raise SentimentServiceError(
            "Sentiment service returned an invalid response"
        )

    return {
        "sentiment": str(result["sentiment"]).lower(),
        "confidence": round(float(result["confidence"]), 4)
    }


def get_categories() -> list[str]:
    return sorted(
        df_products["cluster"]
        .dropna()
        .unique()
        .tolist()
    )


def find_article(category_name: str) -> str | None:
    # JSON format:
    # [{"category": "Tablets", "article": "..."}]
    if isinstance(category_articles, list):
        for item in category_articles:
            if item["category"] == category_name:
                return item["article"]

    # JSON format:
    # {"Tablets": "..."}
    if isinstance(category_articles, dict):
        article = category_articles.get(category_name)

        if isinstance(article, dict):
            return article.get("article")

        return article

    return None


def get_category_details(category_name: str) -> dict | None:
    category_df = df_products[
        df_products["cluster"] == category_name
    ].copy()

    if category_df.empty:
        return None

    # Top 3: highest positive ratio, then average rating
    top3_df = category_df.sort_values(
        by=["positive_ratio", "average_rating"],
        ascending=False
    ).head(3)

    # Worst: highest negative ratio, then lowest rating
    worst_df = category_df.sort_values(
        by=["negative_ratio", "average_rating"],
        ascending=[False, True]
    ).head(1)

    return {
        "category": category_name,
        "product_count": int(category_df["product"].nunique()),
        "review_count": int(category_df["review_count"].sum()),
        "top_products": top3_df.to_dict(orient="records"),
        "worst_product": worst_df.iloc[0].to_dict(),
        "article": find_article(category_name)
    }
