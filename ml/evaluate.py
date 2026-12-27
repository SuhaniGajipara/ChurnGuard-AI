"""Model evaluation metrics and curve generation for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)


def _downsample_curve(x: np.ndarray, y: np.ndarray, max_points: int = 80) -> List[Dict[str, float]]:
    if len(x) <= max_points:
        indices = range(len(x))
    else:
        indices = np.linspace(0, len(x) - 1, max_points, dtype=int)
    return [{"x": round(float(x[i]), 4), "y": round(float(y[i]), 4)} for i in indices]


def evaluate_model(y_true, y_pred, y_proba) -> Dict[str, Any]:
    """Calculate comprehensive classification metrics and curve points."""
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)
    y_proba = np.asarray(y_proba)

    cm = confusion_matrix(y_true, y_pred).tolist()
    fpr, tpr, _ = roc_curve(y_true, y_proba)
    precision_vals, recall_vals, _ = precision_recall_curve(y_true, y_proba)

    return {
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "precision": round(float(precision_score(y_true, y_pred, zero_division=0)), 4),
        "recall": round(float(recall_score(y_true, y_pred, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_true, y_pred, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_true, y_proba)), 4),
        "pr_auc": round(float(average_precision_score(y_true, y_proba)), 4),
        "confusion_matrix": cm,
        "roc_curve": _downsample_curve(fpr, tpr),
        "pr_curve": _downsample_curve(recall_vals, precision_vals),
        "classification_report": classification_report(
            y_true, y_pred, target_names=["No Churn", "Churn"], output_dict=True, zero_division=0
        ),
    }
