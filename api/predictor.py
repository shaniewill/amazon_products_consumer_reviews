import json
import os
from pathlib import Path

import pandas as pd
from dotenv import load_dotenv
from transformers import pipeline


load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

PRODUCTS_PATH = BASE_DIR / "data" / "outputs" / "product_summary.csv"
CLUSTERS_PATH = BASE_DIR / "data" / "outputs" / "clustering_results.csv"
ARTICLES_PATH = BASE_DIR / "data" / "outputs" / "category_articles.json"

HF_MODEL_ID = os.getenv("HF_MODEL_ID", "").strip()
HF_TOKEN = os.getenv("HF_TOKEN")

LOCAL_MODEL_DIR = BASE_DIR / "models" / "distilbert_sentiment"
DEFAULT_MODEL_ID = "cardiffnlp/twitter-roberta-base-sentiment-latest"

if not HF_MODEL_ID:
    if LOCAL_MODEL_DIR.exists():
        HF_MODEL_ID = str(LOCAL_MODEL_DIR)
    else:
        HF_MODEL_ID = DEFAULT_MODEL_ID


# Load sentiment model from Hugging Face Hub or a local model directory
sentiment_model = pipeline(
    task="text-classification",
    model=HF_MODEL_ID,
    tokenizer=HF_MODEL_ID,
    token=HF_TOKEN
)


# Load processed data
df_products = pd.read_csv(PRODUCTS_PATH)
df_clusters = pd.read_csv(CLUSTERS_PATH)

with open(ARTICLES_PATH, "r", encoding="utf-8") as file:
    category_articles = json.load(file)


def predict_sentiment(review: str) -> dict:
    result = sentiment_model(
        review,
        truncation=True,
        max_length=256,
        return_token_type_ids=False
    )[0]

    return {
        "sentiment": result["label"].lower(),
        "confidence": round(float(result["score"]), 4)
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