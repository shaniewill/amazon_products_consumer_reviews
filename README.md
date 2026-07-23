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
Vercel frontend
      |
      v
Render FastAPI backend
      |-- reads product summaries, clustering results, and category articles
      |
      +-- calls Hugging Face Space for live DistilBERT inference
```

The clustering, aggregation, and summarization workflows run offline in the
project notebooks. Their generated CSV and JSON artifacts are served by the
FastAPI application. Only sentiment classification requires live model
inference.

This separation keeps the Render backend within its memory limit: PyTorch and
Transformers run in the Hugging Face Space rather than inside Render.

## Repository structure

```text
api/
  main.py                         FastAPI routes and error handling
  predictor.py                    Data queries and remote sentiment client
  schemas.py                      Request and response models
data/
  raw/                            Original review exports (not deployed)
  processed/                      Intermediate NLP outputs (not deployed)
  outputs/
    product_summary.csv           Aggregated product statistics
    clustering_results.csv        Product clustering results
    category_articles.json        Generated category summaries
hf_space/
  app.py                          Sentiment inference API
  Dockerfile                     CPU Docker image for Hugging Face Spaces
  requirements.txt               Model-service dependencies
frontend/
  app/page.tsx                    Review Intelligence dashboard
  app/globals.css                 Responsive visual system
  public/og.png                   Social sharing preview
notebooks/
  01_EDA.ipynb                    Exploratory data analysis
  21-23_*                         Sentiment classification experiments
  31_category_clustering.ipynb    Product clustering
  41-42_*                         Summary preparation and generation
models/                           Local model artifacts (not deployed)
requirements.txt                 Render backend dependencies
```

## API

### Health check

```http
GET /
```

### Predict review sentiment

```http
POST /predict-sentiment
Content-Type: application/json
```

```json
{
  "review": "This tablet is fast and easy to use."
}
```

Example response:

```json
{
  "sentiment": "positive",
  "confidence": 0.9972
}
```

### List categories

```http
GET /categories
```

### Get category insights

```http
GET /category/{category_name}
```

The category response includes product and review counts, the three
best-performing products, the worst-performing product, and a generated
category article.

Interactive OpenAPI documentation is available at `/docs`.

## Local development

Create and activate a virtual environment, then install the backend
dependencies:

```bash
python -m venv .venv
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and configure:

```env
HF_INFERENCE_URL=https://shanhugface-amazon-review-sentiment-api.hf.space/predict
HF_INFERENCE_TIMEOUT=90
```

Start the API:

```bash
uvicorn api.main:app --reload
```

Open:

```text
http://localhost:8000/docs
```

## Deployment

### Hugging Face Space

The `hf_space/` directory contains the Docker application used to serve the
fine-tuned model.

Space variable:

```env
HF_MODEL_ID=shanhugface/distilbert-amazon-sentiment
```

The public model endpoint is:

```text
https://shanhugface-amazon-review-sentiment-api.hf.space/predict
```

### Render backend

Build command:

```bash
pip install -r requirements.txt
```

Start command:

```bash
uvicorn api.main:app --host 0.0.0.0 --port $PORT
```

Required environment variables:

```env
HF_INFERENCE_URL=https://shanhugface-amazon-review-sentiment-api.hf.space/predict
HF_INFERENCE_TIMEOUT=90
```

Backend URL:

```text
https://amazon-products-consumer-reviews.onrender.com
```

### Vercel frontend

The production-ready frontend is located in `frontend/`. In Vercel, set the
project Root Directory to `frontend`. The included `vercel.json` selects the
standard Next.js production build, and the application already uses the public
Render API as its data source. No frontend environment variables are required;
secrets and model tokens must not be exposed to the browser.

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
