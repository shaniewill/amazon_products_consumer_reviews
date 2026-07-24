# Amazon Product Review Intelligence

An end-to-end NLP product for exploring Amazon customer feedback. The project
combines a fine-tuned DistilBERT sentiment classifier with product clustering,
aggregated product statistics, and generated category summaries.

## Live product

- **Web app:** https://amazon-products-consumer-reviews-2.vercel.app
- **Backend API:** https://amazon-products-consumer-reviews.onrender.com
- **Interactive API docs:** https://amazon-products-consumer-reviews.onrender.com/docs
- **Model service:** https://huggingface.co/spaces/shanhugface/amazon-review-sentiment-api
- **Fine-tuned model:** https://huggingface.co/shanhugface/distilbert-amazon-sentiment

## Product features

- Classify a new review as negative, neutral, or positive.
- Browse product categories created during the clustering workflow.
- Compare top-performing and worst-performing products in each category.
- View review counts, average ratings, sentiment ratios, and generated category
  articles.

## Architecture

```text
Vercel frontend → Render FastAPI → Hugging Face Space (sentiment)
                              └─ precomputed insights (clustering/summaries)
```

Clustering and summaries are generated offline. Live DistilBERT inference runs
in Hugging Face Space, keeping the Render backend lightweight.

## Repository structure

```text
api/          FastAPI backend
frontend/     Next.js web app
hf_space/     DistilBERT inference service
data/outputs/ Precomputed product and category insights
notebooks/    EDA, training, clustering, and summarization
models/       Local model artifacts (not deployed)
```

## API

- `GET /` — health check
- `POST /predict-sentiment` — classify a review
- `GET /categories` — list categories
- `GET /category/{category_name}` — product statistics and category summary

Request example: `{"review": "This tablet is fast and easy to use."}`. See the
[interactive API documentation](https://amazon-products-consumer-reviews.onrender.com/docs)
for schemas and responses.

## Local development

```bash
python -m venv .venv
pip install -r requirements.txt
copy .env.example .env
uvicorn api.main:app --reload
```

API docs: `http://localhost:8000/docs`. Frontend instructions are in
[`frontend/README.md`](frontend/README.md).

## Deployment

| Service | Source/configuration |
|---|---|
| Hugging Face Space | Deploy `hf_space/`; set `HF_MODEL_ID` |
| Render | Install root `requirements.txt`; run `uvicorn api.main:app --host 0.0.0.0 --port $PORT`; set `HF_INFERENCE_URL` |
| Vercel | Set Root Directory to `frontend`; no environment variables required |

Public deployment links are listed under **Live product** above.

## Model and data notes

- The sentiment classifier is a fine-tuned DistilBERT sequence-classification
  model with negative, neutral, and positive labels.
- Product names are used as the trusted grouping key because the source product
  IDs contain known inconsistencies.
- The review data is strongly imbalanced toward positive and five-star reviews.
- Raw datasets, intermediate files, local virtual environments, secrets, and
  model weights are excluded from deployment through `.gitignore`.

## Technology

- FastAPI and Uvicorn
- Hugging Face Transformers
- PyTorch
- Pandas
- Hugging Face Spaces
- Render
- Vercel
