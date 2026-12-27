"""Preprocessing pipelines and stratified splitting for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, Tuple
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ml.data_loader import REQUIRED_FEATURE_COLUMNS, TARGET_COLUMN
from ml.feature_engineering import (
    BASE_CATEGORICAL_COLUMNS,
    BASE_NUMERIC_COLUMNS,
    ENGINEERED_CATEGORICAL_COLUMNS,
    ENGINEERED_NUMERIC_COLUMNS,
    TelcoFeatureEngineer,
)

ALL_NUMERIC_FEATURES = BASE_NUMERIC_COLUMNS + ENGINEERED_NUMERIC_COLUMNS
ALL_CATEGORICAL_FEATURES = BASE_CATEGORICAL_COLUMNS + ENGINEERED_CATEGORICAL_COLUMNS


def build_preprocessor() -> ColumnTransformer:
    """Build ColumnTransformer for numeric scaling and categorical one-hot encoding."""
    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipeline, ALL_NUMERIC_FEATURES),
            ("cat", categorical_pipeline, ALL_CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def build_feature_pipeline() -> Pipeline:
    """Full reusable preprocessing pipeline including feature engineering."""
    return Pipeline(
        steps=[
            ("feature_engineering", TelcoFeatureEngineer()),
            ("preprocessor", build_preprocessor()),
        ]
    )


def split_data(
    df: pd.DataFrame,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Stratified train-test split preventing data leakage."""
    X = df[REQUIRED_FEATURE_COLUMNS].copy()
    y = df[TARGET_COLUMN].astype(int).copy()
    return train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )


def analyze_class_imbalance(y: pd.Series) -> Dict[str, Any]:
    """Compute class distribution and imbalance ratio."""
    counts = y.value_counts().to_dict()
    total = int(len(y))
    pos = int(counts.get(1, 0))
    neg = int(counts.get(0, 0))
    ratio = round(neg / pos, 2) if pos > 0 else 0.0
    return {
        "total": total,
        "churn_yes": pos,
        "churn_no": neg,
        "positive_rate": round(pos / total, 4) if total > 0 else 0.0,
        "imbalance_ratio": ratio,
    }
