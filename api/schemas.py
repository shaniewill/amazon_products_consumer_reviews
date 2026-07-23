from pydantic import BaseModel, Field


class ReviewInput(BaseModel):
    review: str = Field(min_length=1)


class SentimentOutput(BaseModel):
    sentiment: str
    confidence: float