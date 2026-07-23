---
title: Amazon Review Sentiment Model
emoji: 🛒
colorFrom: blue
colorTo: yellow
sdk: docker
app_port: 7860
---

# Amazon Review Sentiment Model

This Docker Space serves the project's fine-tuned sentiment model.

Before the Space builds, configure:

- Variable `HF_MODEL_ID`: the Hugging Face model repository ID, for example
  `username/model-name`.
- Secret `HF_TOKEN`: a Hugging Face read token, only when the model repository
  is private.

The prediction endpoint is:

```text
POST /predict
```

Example request:

```json
{
  "review": "The tablet is fast and easy to use."
}
```
