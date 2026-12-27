"""Reusable feature engineering transformer for ChurnGuard AI."""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

SERVICE_COLUMNS = [
    "PhoneService",
    "OnlineSecurity",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
]

BASE_NUMERIC_COLUMNS = ["tenure", "MonthlyCharges", "TotalCharges"]

BASE_CATEGORICAL_COLUMNS = [
    "PhoneService",
    "InternetService",
    "OnlineSecurity",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
]

ENGINEERED_NUMERIC_COLUMNS = [
    "avg_monthly_spend",
    "num_services",
    "high_monthly_charges",
]

ENGINEERED_CATEGORICAL_COLUMNS = [
    "tenure_category",
    "loyalty_category",
    "contract_category",
    "service_usage_profile",
]


class TelcoFeatureEngineer(BaseEstimator, TransformerMixin):
    """Creates domain-specific churn features consistently for training and inference."""

    def __init__(self) -> None:
        self.monthly_charge_threshold_: float = 70.0

    def fit(self, X: pd.DataFrame, y=None):
        df = self._ensure_df(X)
        charges = pd.to_numeric(df["MonthlyCharges"], errors="coerce")
        if charges.notna().any():
            self.monthly_charge_threshold_ = float(charges.median())
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = self._ensure_df(X).copy()

        tenure = pd.to_numeric(df["tenure"], errors="coerce").fillna(0.0).clip(lower=0.0)
        monthly = pd.to_numeric(df["MonthlyCharges"], errors="coerce").fillna(0.0).clip(lower=0.0)
        total = pd.to_numeric(df["TotalCharges"], errors="coerce").fillna(0.0).clip(lower=0.0)

        df["tenure"] = tenure
        df["MonthlyCharges"] = monthly
        df["TotalCharges"] = total

        # Average monthly spending
        df["avg_monthly_spend"] = np.where(tenure > 0, total / tenure, monthly)

        # Number of subscribed services
        num_services = np.zeros(len(df), dtype=float)
        for col in SERVICE_COLUMNS:
            if col in df.columns:
                num_services += (df[col].astype(str).str.strip().str.lower() == "yes").astype(float)
        df["num_services"] = num_services

        # High monthly charges indicator
        df["high_monthly_charges"] = (monthly >= self.monthly_charge_threshold_).astype(int)

        # Tenure category
        df["tenure_category"] = pd.cut(
            tenure,
            bins=[-1, 12, 24, 48, 1000],
            labels=["0-12m", "13-24m", "25-48m", "49m+"],
        ).astype(str)

        # Loyalty category
        df["loyalty_category"] = np.where(
            tenure >= 36, "Loyal", np.where(tenure >= 12, "Regular", "New")
        )

        # Contract category
        df["contract_category"] = np.where(
            df["Contract"].astype(str).str.strip().str.lower() == "month-to-month",
            "Flexible",
            "Long-Term",
        )

        # Service usage profile
        df["service_usage_profile"] = np.where(
            num_services >= 4, "Heavy", np.where(num_services >= 2, "Moderate", "Light")
        )

        return df

    @staticmethod
    def _ensure_df(X) -> pd.DataFrame:
        if isinstance(X, pd.DataFrame):
            return X
        raise TypeError("TelcoFeatureEngineer expects a pandas DataFrame.")
