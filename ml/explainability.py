"""Explainable AI module using SHAP for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
import pandas as pd

from ml.data_loader import REQUIRED_FEATURE_COLUMNS

try:
    import shap
    HAS_SHAP = True
except ImportError:
    HAS_SHAP = False


def _get_feature_names(pipeline) -> List[str]:
    preprocessor = pipeline.named_steps["preprocessor"]
    try:
        return list(preprocessor.get_feature_names_out())
    except Exception:
        return [f"feature_{i}" for i in range(preprocessor.transform(pd.DataFrame()).shape[1])]


def _clean_feature_name(name: str) -> str:
    return name.replace("num__", "").replace("cat__", "").replace("_", " ").strip()


def _transform_input(pipeline, X: pd.DataFrame) -> np.ndarray:
    fe = pipeline.named_steps["feature_engineering"]
    pre = pipeline.named_steps["preprocessor"]
    X_fe = fe.transform(X[REQUIRED_FEATURE_COLUMNS])
    return pre.transform(X_fe)


def explain_customer(pipeline, customer_data: Dict[str, Any], top_n: int = 8) -> Dict[str, Any]:
    """Compute top positive and negative contributing factors for an individual customer."""
    df = pd.DataFrame([customer_data])
    X_trans = _transform_input(pipeline, df)
    feature_names = _get_feature_names(pipeline)
    estimator = pipeline.named_steps["model"]

    if HAS_SHAP:
        try:
            explainer = shap.TreeExplainer(estimator)
            shap_values = explainer.shap_values(X_trans)
            if isinstance(shap_values, list):
                vals = np.asarray(shap_values[1])[0]
            elif getattr(shap_values, "ndim", 1) == 3:
                vals = np.asarray(shap_values)[0, :, 1]
            else:
                vals = np.asarray(shap_values)[0]
            method = "SHAP TreeExplainer"
        except Exception:
            if hasattr(estimator, "coef_"):
                vals = np.asarray(estimator.coef_[0]) * np.asarray(X_trans[0])
                method = "Linear Coefficient Contribution"
            elif hasattr(estimator, "feature_importances_"):
                vals = np.asarray(estimator.feature_importances_) * np.asarray(X_trans[0])
                method = "Feature Importance Contribution"
            else:
                return {"method": "Unavailable", "note": "SHAP explainer not supported for this model.", "factors": []}
    elif hasattr(estimator, "coef_"):
        vals = np.asarray(estimator.coef_[0]) * np.asarray(X_trans[0])
        method = "Linear Coefficient Contribution (install shap for TreeExplainer)"
    else:
        return {"method": "Unavailable", "note": "Install the shap package to enable SHAP explanations.", "factors": []}

    pairs = [
        {
            "feature": _clean_feature_name(feature_names[i]),
            "contribution": round(float(vals[i]), 4),
            "direction": "Increases Churn Risk" if vals[i] > 0 else "Decreases Churn Risk",
        }
        for i in range(min(len(feature_names), len(vals)))
    ]
    pairs.sort(key=lambda d: abs(d["contribution"]), reverse=True)
    return {"method": method, "factors": pairs[:top_n]}


def global_feature_importance(pipeline, top_n: int = 12) -> List[Dict[str, Any]]:
    """Return global feature importance from the fitted model."""
    feature_names = _get_feature_names(pipeline)
    estimator = pipeline.named_steps["model"]

    if hasattr(estimator, "feature_importances_"):
        importances = np.asarray(estimator.feature_importances_)
    elif hasattr(estimator, "coef_"):
        importances = np.abs(np.asarray(estimator.coef_[0]))
    else:
        return []

    total = float(importances.sum()) or 1.0
    items = [
        {
            "feature": _clean_feature_name(feature_names[i]),
            "importance": round(float(importances[i] / total), 4),
        }
        for i in range(min(len(feature_names), len(importances)))
    ]
    items.sort(key=lambda d: d["importance"], reverse=True)
    return items[:top_n]
