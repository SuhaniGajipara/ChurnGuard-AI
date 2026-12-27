"""Pydantic request and response schemas for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class CustomerPredictionRequest(BaseModel):
    customerID: Optional[str] = Field(default=None, description="Optional customer identifier")
    tenure: int = Field(..., ge=0, le=120)
    PhoneService: str = Field(..., examples=["Yes", "No"])
    InternetService: str = Field(..., examples=["DSL", "Fiber optic", "No"])
    OnlineSecurity: str = Field(..., examples=["Yes", "No", "No internet service"])
    DeviceProtection: str = Field(..., examples=["Yes", "No", "No internet service"])
    TechSupport: str = Field(..., examples=["Yes", "No", "No internet service"])
    StreamingTV: str = Field(..., examples=["Yes", "No", "No internet service"])
    StreamingMovies: str = Field(..., examples=["Yes", "No", "No internet service"])
    Contract: str = Field(..., examples=["Month-to-month", "One year", "Two year"])
    PaperlessBilling: str = Field(..., examples=["Yes", "No"])
    PaymentMethod: str = Field(
        ...,
        examples=[
            "Electronic check",
            "Mailed check",
            "Bank transfer (automatic)",
            "Credit card (automatic)",
        ],
    )
    MonthlyCharges: float = Field(..., ge=0, le=1000)
    TotalCharges: float = Field(..., ge=0, le=50000)


class FactorContribution(BaseModel):
    feature: str
    contribution: float
    direction: str


class RecommendationItem(BaseModel):
    action: str
    reason: str
    priority: str


class PredictionResponse(BaseModel):
    prediction_id: Optional[int] = None
    customer_id: Optional[str] = None
    churn_probability: float
    churn_probability_pct: float
    prediction: str
    risk_level: str
    model_name: str
    model_version: str
    threshold_note: str
    explanation_method: str
    contributing_factors: List[FactorContribution]
    recommendations: List[RecommendationItem]
