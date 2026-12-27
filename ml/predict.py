"""Inference and risk classification module for ChurnGuard AI."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import pandas as pd

from ml.data_loader import REQUIRED_FEATURE_COLUMNS, clean_telco_dataframe

MODEL_DIR = Path("ml/models")
BEST_MODEL_PATH = MODEL_DIR / "best_churn_model.joblib"
METADATA_PATH = MODEL_DIR / "model_metadata.json"


def load_model_and_metadata(model_dir: Optional[str | Path] = None):
    d = Path(model_dir) if model_dir else MODEL_DIR
    model_path = d / "best_churn_model.joblib"
    meta_path = d / "model_metadata.json"
    if not model_path.exists():
        raise FileNotFoundError(
            f"Trained model not found at '{model_path}'. Run `python -m ml.train` after placing the dataset in data/."
        )
    model = joblib.load(model_path)
    metadata = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    return model, metadata


def classify_risk(
    probability: float,
    low_threshold: float = 0.30,
    high_threshold: float = 0.60,
) -> str:
    """Classify churn probability using configurable business-defined thresholds."""
    if probability < low_threshold:
        return "Low Risk"
    if probability <= high_threshold:
        return "Medium Risk"
    return "High Risk"


def predict_single(
    customer_data: Dict[str, Any],
    model=None,
    metadata: Optional[Dict[str, Any]] = None,
    low_threshold: float = 0.30,
    high_threshold: float = 0.60,
) -> Dict[str, Any]:
    """Predict churn probability for a single customer record."""
    if model is None:
        model, metadata = load_model_and_metadata()
    df = pd.DataFrame([customer_data])
    cleaned = clean_telco_dataframe(df, require_target=False)
    X = cleaned[REQUIRED_FEATURE_COLUMNS]

    proba = float(model.predict_proba(X)[0, 1])
    proba = max(0.0, min(1.0, proba))
    prediction = 1 if proba >= 0.5 else 0
    risk_level = classify_risk(proba, low_threshold, high_threshold)

    return {
        "churn_probability": round(proba, 4),
        "churn_probability_pct": round(proba * 100, 2),
        "prediction": "Yes" if prediction == 1 else "No",
        "risk_level": risk_level,
        "model_name": (metadata or {}).get("model_name", "Unknown"),
        "model_version": (metadata or {}).get("model_version", "Unknown"),
        "threshold_note": (
            f"Business-defined thresholds: Low < {int(low_threshold * 100)}%, "
            f"Medium {int(low_threshold * 100)}%–{int(high_threshold * 100)}%, "
            f"High > {int(high_threshold * 100)}%. Probabilities are estimates, not guarantees."
        ),
    }


def predict_batch(
    df: pd.DataFrame,
    model=None,
    metadata: Optional[Dict[str, Any]] = None,
    low_threshold: float = 0.30,
    high_threshold: float = 0.60,
) -> List[Dict[str, Any]]:
    """Run batch churn prediction on a validated DataFrame."""
    if model is None:
        model, metadata = load_model_and_metadata()
    cleaned = clean_telco_dataframe(df, require_target=False)
    X = cleaned[REQUIRED_FEATURE_COLUMNS]
    probas = model.predict_proba(X)[:, 1]

    results: List[Dict[str, Any]] = []
    for idx, proba in enumerate(probas):
        p = max(0.0, min(1.0, float(proba)))
        row_id = str(cleaned.loc[idx, "customerID"]) if "customerID" in cleaned.columns else f"CUST-{idx + 1:04d}"
        results.append(
            {
                "customerID": row_id,
                "tenure": int(cleaned.loc[idx, "tenure"]),
                "Contract": str(cleaned.loc[idx, "Contract"]),
                "MonthlyCharges": round(float(cleaned.loc[idx, "MonthlyCharges"]), 2),
                "TotalCharges": round(float(cleaned.loc[idx, "TotalCharges"]), 2),
                "churn_probability": round(p, 4),
                "churn_probability_pct": round(p * 100, 2),
                "prediction": "Yes" if p >= 0.5 else "No",
                "risk_level": classify_risk(p, low_threshold, high_threshold),
            }
        )
    return results
