"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE =
  "https://amazon-products-consumer-reviews.onrender.com";

type Product = {
  product: string;
  review_count: number;
  average_rating: number;
  positive_ratio: number;
  neutral_ratio: number;
  negative_ratio: number;
};

type CategoryDetails = {
  category: string;
  product_count: number;
  review_count: number;
  top_products: Product[];
  worst_product: Product;
  article: string | null;
};

type Prediction = {
  sentiment: string;
  confidence: number;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function cleanText(value: string) {
  return value
    .replaceAll("â", "—")
    .replaceAll("â", "’")
    .replaceAll("â", "–")
    .replaceAll("â", "“")
    .replaceAll("â", "”");
}

function articleBlocks(article: string | null) {
  if (!article) return [];

  return cleanText(article)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function SentimentBars({ product }: { product: Product }) {
  const segments = [
    { label: "Positive", value: product.positive_ratio, tone: "positive" },
    { label: "Neutral", value: product.neutral_ratio, tone: "neutral" },
    { label: "Negative", value: product.negative_ratio, tone: "negative" },
  ];

  return (
    <div className="sentiment-bars" aria-label="Sentiment distribution">
      <div className="sentiment-track">
        {segments.map((segment) => (
          <span
            className={segment.tone}
            key={segment.label}
            style={{ width: `${segment.value * 100}%` }}
          />
        ))}
      </div>
      <div className="sentiment-legend">
        {segments.map((segment) => (
          <span key={segment.label}>
            <i className={segment.tone} />
            {Math.round(segment.value * 100)}% {segment.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function LoadingCard() {
  return (
    <div className="loading-card" aria-live="polite">
      <span className="loading-orbit" />
      <div>
        <strong>Waking the insight engine</strong>
        <p>Free services may need a moment after being idle.</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [details, setDetails] = useState<CategoryDetails | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [review, setReview] = useState(
    "The screen is bright, setup was simple, and the battery lasts all day."
  );
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await fetch(`${API_BASE}/categories`);
        if (!response.ok) throw new Error("Could not load categories");
        const data = (await response.json()) as { categories: string[] };
        setCategories(data.categories);
        setSelectedCategory(
          data.categories.includes("Tablets")
            ? "Tablets"
            : data.categories[0] ?? ""
        );
      } catch {
        setCategoryError(
          "The analytics service is taking longer than expected. Try again shortly."
        );
        setCategoryLoading(false);
      }
    }

    loadCategories();
  }, []);

  useEffect(() => {
    if (!selectedCategory) return;

    async function loadCategory() {
      setCategoryLoading(true);
      setCategoryError("");
      try {
        const response = await fetch(
          `${API_BASE}/category/${encodeURIComponent(selectedCategory)}`
        );
        if (!response.ok) throw new Error("Could not load category");
        setDetails((await response.json()) as CategoryDetails);
      } catch {
        setCategoryError(
          "We could not load this category. The service may be waking up."
        );
      } finally {
        setCategoryLoading(false);
      }
    }

    loadCategory();
  }, [selectedCategory]);

  async function analyzeReview() {
    if (!review.trim()) return;
    setPredictionLoading(true);
    setPredictionError("");
    setPrediction(null);

    try {
      const response = await fetch(`${API_BASE}/predict-sentiment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ review: review.trim() }),
      });
      if (!response.ok) throw new Error("Prediction failed");
      setPrediction((await response.json()) as Prediction);
    } catch {
      setPredictionError(
        "The model is unavailable right now. Please wait a moment and retry."
      );
    } finally {
      setPredictionLoading(false);
    }
  }

  const article = useMemo(
    () => articleBlocks(details?.article ?? null),
    [details?.article]
  );

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Review Intelligence home">
          <span className="brand-mark">RI</span>
          <span>
            <strong>Review Intelligence</strong>
            <small>Amazon product signals</small>
          </span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#overview">Overview</a>
          <a href="#products">Products</a>
          <a href="#analyzer">Analyzer</a>
        </nav>
        <span className="live-badge">
          <i />
          Live model
        </span>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">Customer signal, made actionable</p>
          <h1>
            Know what customers
            <br />
            <em>really think.</em>
          </h1>
          <p className="hero-description">
            Turn thousands of Amazon reviews into clear product decisions.
            Explore category performance, spot risk, and test new feedback with
            a fine-tuned sentiment model.
          </p>
          <div className="hero-actions">
            <a className="button primary" href="#overview">
              Explore insights <span>↓</span>
            </a>
            <a className="text-link" href="#analyzer">
              Try the live analyzer <span>→</span>
            </a>
          </div>
        </div>
        <div className="signal-card" aria-label="Live customer signal">
          <div className="signal-card-head">
            <span>Signal snapshot</span>
            <span className="signal-date">LIVE</span>
          </div>
          <div className="signal-score">
            <span className="score-orbit">
              <strong>91%</strong>
              <small>positive</small>
            </span>
          </div>
          <blockquote>
            “Fast, easy to use, and excellent value for the price.”
          </blockquote>
          <div className="mini-metrics">
            <span>
              <small>MODEL</small>
              DistilBERT
            </span>
            <span>
              <small>OUTPUT</small>3 classes
            </span>
          </div>
        </div>
      </section>

      <section className="overview-section" id="overview">
        <div className="section-intro">
          <div>
            <p className="eyebrow">Category intelligence</p>
            <h2>See the market at a glance.</h2>
          </div>
          <p>
            Select a category to compare customer reception, leading products,
            and the signals worth acting on.
          </p>
        </div>

        <div className="category-tabs" role="tablist" aria-label="Categories">
          {categories.map((category) => (
            <button
              aria-selected={selectedCategory === category}
              className={selectedCategory === category ? "active" : ""}
              key={category}
              onClick={() => setSelectedCategory(category)}
              role="tab"
              type="button"
            >
              {category}
            </button>
          ))}
        </div>

        {categoryLoading ? (
          <LoadingCard />
        ) : categoryError ? (
          <div className="error-card">
            <strong>Insights temporarily unavailable</strong>
            <p>{categoryError}</p>
            <button
              className="button secondary"
              onClick={() => window.location.reload()}
              type="button"
            >
              Retry
            </button>
          </div>
        ) : details ? (
          <>
            <div className="metric-grid">
              <article className="metric-card featured">
                <span className="metric-index">01</span>
                <p>Selected category</p>
                <strong>{details.category}</strong>
                <small>Clustered from customer review data</small>
              </article>
              <article className="metric-card">
                <span className="metric-index">02</span>
                <p>Products analyzed</p>
                <strong>{formatNumber(details.product_count)}</strong>
                <small>Unique product names</small>
              </article>
              <article className="metric-card">
                <span className="metric-index">03</span>
                <p>Customer reviews</p>
                <strong>{formatNumber(details.review_count)}</strong>
                <small>Signals behind this view</small>
              </article>
              <article className="metric-card accent">
                <span className="metric-index">04</span>
                <p>Decision brief</p>
                <strong>{article.length}</strong>
                <small>Evidence-backed sections</small>
              </article>
            </div>

            <div className="products-layout" id="products">
              <section className="top-products">
                <div className="panel-heading">
                  <div>
                    <p className="eyebrow">Performance leaders</p>
                    <h3>Top products</h3>
                  </div>
                  <span>Ranked by positive ratio</span>
                </div>
                <div className="product-list">
                  {details.top_products.map((product, index) => (
                    <article className="product-row" key={product.product}>
                      <span className="rank">0{index + 1}</span>
                      <div className="product-main">
                        <h4>{cleanText(product.product)}</h4>
                        <div className="product-meta">
                          <span>
                            <strong>{product.average_rating.toFixed(1)}</strong>{" "}
                            avg. rating
                          </span>
                          <span>
                            {formatNumber(product.review_count)} reviews
                          </span>
                        </div>
                        <SentimentBars product={product} />
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <aside className="risk-panel">
                <p className="eyebrow">Watch list</p>
                <h3>Product needing attention</h3>
                <p className="risk-product">
                  {cleanText(details.worst_product.product)}
                </p>
                <div className="risk-score">
                  <strong>{details.worst_product.average_rating.toFixed(1)}</strong>
                  <span>
                    average rating
                    <small>
                      {formatNumber(details.worst_product.review_count)} reviews
                    </small>
                  </span>
                </div>
                <SentimentBars product={details.worst_product} />
                <p className="risk-note">
                  “Worst” is relative to this category and does not necessarily
                  indicate poor overall reception.
                </p>
              </aside>
            </div>
          </>
        ) : null}
      </section>

      <section className="analyzer-section" id="analyzer">
        <div className="analyzer-copy">
          <p className="eyebrow light">Fine-tuned classification</p>
          <h2>Test the voice of your customer.</h2>
          <p>
            Paste any English-language product review. The project’s custom
            DistilBERT model will classify it as positive, neutral, or negative.
          </p>
          <dl>
            <div>
              <dt>Model</dt>
              <dd>DistilBERT</dd>
            </div>
            <div>
              <dt>Classes</dt>
              <dd>3 sentiments</dd>
            </div>
            <div>
              <dt>Limit</dt>
              <dd>256 tokens</dd>
            </div>
          </dl>
        </div>
        <div className="analyzer-card">
          <label htmlFor="review-input">Customer review</label>
          <textarea
            id="review-input"
            maxLength={1500}
            onChange={(event) => setReview(event.target.value)}
            placeholder="Paste a product review here..."
            value={review}
          />
          <div className="textarea-footer">
            <span>{review.length} / 1500</span>
            <button
              className="button analyze"
              disabled={predictionLoading || !review.trim()}
              onClick={analyzeReview}
              type="button"
            >
              {predictionLoading ? "Analyzing…" : "Analyze sentiment"}
            </button>
          </div>

          {predictionLoading && (
            <div className="prediction-state">
              <span className="loading-orbit small" />
              Running your review through the model…
            </div>
          )}
          {predictionError && (
            <p className="prediction-error">{predictionError}</p>
          )}
          {prediction && (
            <div className={`prediction-result ${prediction.sentiment}`}>
              <div>
                <small>Predicted sentiment</small>
                <strong>{prediction.sentiment}</strong>
              </div>
              <div className="confidence">
                <span
                  style={{ "--confidence": prediction.confidence } as React.CSSProperties}
                >
                  {Math.round(prediction.confidence * 100)}%
                </span>
                <small>confidence</small>
              </div>
            </div>
          )}
        </div>
      </section>

      {details && article.length > 0 && (
        <section className="brief-section">
          <div className="brief-sidebar">
            <p className="eyebrow">Generated brief</p>
            <h2>What the reviews reveal.</h2>
            <p>
              A decision-ready synthesis of the strongest products, recurring
              customer praise, and common friction points.
            </p>
            <span className="brief-category">{details.category}</span>
          </div>
          <article className="brief-article">
            {article.map((block, index) => {
              if (block.startsWith("# ")) {
                return <h3 key={index}>{block.replace(/^# /, "")}</h3>;
              }
              if (block.startsWith("## ")) {
                return <h4 key={index}>{block.replace(/^## /, "")}</h4>;
              }
              return (
                <p key={index}>
                  {block.split(/(\*\*.*?\*\*)/).map((part, partIndex) =>
                    part.startsWith("**") ? (
                      <strong key={partIndex}>{part.replaceAll("**", "")}</strong>
                    ) : (
                      part
                    )
                  )}
                </p>
              );
            })}
          </article>
        </section>
      )}

      <footer>
        <div className="brand footer-brand">
          <span className="brand-mark">RI</span>
          <span>
            <strong>Review Intelligence</strong>
            <small>Built from real customer signals</small>
          </span>
        </div>
        <p>
          Amazon consumer review analysis · DistilBERT · Clustering ·
          Summarization
        </p>
        <a href="https://amazon-products-consumer-reviews.onrender.com/docs">
          API documentation ↗
        </a>
      </footer>
    </main>
  );
}
