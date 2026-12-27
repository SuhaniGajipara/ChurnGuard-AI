"""Service layer bridging FastAPI routes with the ML package and dataset."""
from __future__ import annotations

import logging
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd

from backend.app.core.config import settings
from ml.data_loader import dataset_exists, load_dataset, summarize_dataset
from ml.explainability import explain_customer, global_feature_importance
from ml.predict import load_model_and_metadata, predict_batch, predict_single
from ml.recommendation_engine import generate_recommendations
from ml.segmentation import run_segmentation

logger = logging.getLogger(__name__)


class MLService:
    def __init__(self) -> None:
        self.model = None
        self.metadata: Dict[str, Any] = {}
        self.load_model()

    def load_model(self) -> bool:
        try:
            self.model, self.metadata = load_model_and_metadata(settings.model_dir)
            logger.info("Loaded ML model: %s (%s)", self.metadata.get("model_name"), self.metadata.get("model_version"))
            return True
        except FileNotFoundError:
            logger.warning("No trained model found in %s. Train using `python -m ml.train`.", settings.model_dir)
            self.model = None
            self.metadata = {}
            return False

    @property
    def is_model_ready(self) -> bool:
        return self.model is not None

    @property
    def is_dataset_ready(self) -> bool:
        return dataset_exists(settings.data_path)

    def get_model_info(self) -> Dict[str, Any]:
        if not self.is_model_ready:
            return {
                "ready": False,
                "message": (
                    "Trained model not available. Place WA_Fn-UseC_-Telco-Customer-Churn.csv "
                    "in data/ and run `python -m ml.train`."
                ),
            }
        return {
            "ready": True,
            "model_name": self.metadata.get("model_name"),
            "model_version": self.metadata.get("model_version"),
            "trained_at": self.metadata.get("trained_at"),
            "dataset_version": self.metadata.get("dataset_version"),
            "dataset_rows": self.metadata.get("dataset_rows"),
            "smote_applied_on_train": self.metadata.get("smote_applied_on_train"),
            "selection_criterion": self.metadata.get("selection_criterion"),
            "low_risk_threshold": settings.low_risk_threshold,
            "high_risk_threshold": settings.high_risk_threshold,
        }

    def get_model_performance(self) -> Dict[str, Any]:
        if not self.is_model_ready:
            return {"ready": False, "message": "Model not trained yet."}
        return {
            "ready": True,
            "model_name": self.metadata.get("model_name"),
            "model_version": self.metadata.get("model_version"),
            "trained_at": self.metadata.get("trained_at"),
            "best_metrics": self.metadata.get("best_metrics", {}),
            "model_comparison": self.metadata.get("model_comparison", {}),
            "class_imbalance": self.metadata.get("class_imbalance", {}),
            "global_feature_importance": global_feature_importance(self.model, top_n=12),
        }

    def predict_one(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        if not self.is_model_ready:
            raise RuntimeError(
                "Model artifact not found. Place the dataset in data/ and run `python -m ml.train`."
            )
        result = predict_single(
            payload,
            model=self.model,
            metadata=self.metadata,
            low_threshold=settings.low_risk_threshold,
            high_threshold=settings.high_risk_threshold,
        )
        explanation = explain_customer(self.model, payload, top_n=8)
        recs = generate_recommendations(
            payload,
            result["churn_probability"],
            explanation.get("factors", []),
        )
        result["explanation_method"] = explanation.get("method", "Unavailable")
        result["contributing_factors"] = explanation.get("factors", [])
        result["recommendations"] = recs
        return result

    def predict_dataframe(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        if not self.is_model_ready:
            raise RuntimeError(
                "Model artifact not found. Place the dataset in data/ and run `python -m ml.train`."
            )
        return predict_batch(
            df,
            model=self.model,
            metadata=self.metadata,
            low_threshold=settings.low_risk_threshold,
            high_threshold=settings.high_risk_threshold,
        )

    def get_analytics(self) -> Dict[str, Any]:
        if not self.is_dataset_ready:
            return {
                "ready": False,
                "message": (
                    f"Dataset not found at '{settings.data_path}'. "
                    "Download WA_Fn-UseC_-Telco-Customer-Churn.csv from Kaggle and place it in data/."
                ),
            }
        df = load_dataset(settings.data_path, require_target=True)
        summary = summarize_dataset(df)

        # Contract breakdown
        contract_stats = (
            df.groupby("Contract")["Churn"]
            .agg(total="count", churned="sum")
            .reset_index()
        )
        contract_stats["churn_rate"] = (contract_stats["churned"] / contract_stats["total"]).round(4)

        # Payment method breakdown
        payment_stats = (
            df.groupby("PaymentMethod")["Churn"]
            .agg(total="count", churned="sum")
            .reset_index()
        )
        payment_stats["churn_rate"] = (payment_stats["churned"] / payment_stats["total"]).round(4)

        # Internet service breakdown
        internet_stats = (
            df.groupby("InternetService")["Churn"]
            .agg(total="count", churned="sum")
            .reset_index()
        )
        internet_stats["churn_rate"] = (internet_stats["churned"] / internet_stats["total"]).round(4)

        # Tenure buckets
        bins = [-1, 12, 24, 36, 48, 60, 100]
        labels = ["0-12m", "13-24m", "25-36m", "37-48m", "49-60m", "61m+"]
        df["tenure_bucket"] = pd.cut(df["tenure"], bins=bins, labels=labels)
        tenure_stats = (
            df.groupby("tenure_bucket", observed=False)["Churn"]
            .agg(total="count", churned="sum")
            .reset_index()
        )
        tenure_stats["churn_rate"] = (tenure_stats["churned"] / tenure_stats["total"].replace(0, 1)).round(4)
        tenure_stats["tenure_bucket"] = tenure_stats["tenure_bucket"].astype(str)

        return {
            "ready": True,
            "summary": summary,
            "avg_tenure": round(float(df["tenure"].mean()), 1),
            "avg_monthly_charges": round(float(df["MonthlyCharges"].mean()), 2),
            "by_contract": contract_stats.to_dict(orient="records"),
            "by_payment": payment_stats.to_dict(orient="records"),
            "by_internet": internet_stats.to_dict(orient="records"),
            "by_tenure": tenure_stats.to_dict(orient="records"),
        }

    def get_segments(self, k: int = 4) -> Dict[str, Any]:
        if not self.is_dataset_ready:
            return {"ready": False, "message": f"Dataset not found at '{settings.data_path}'."}
        df = load_dataset(settings.data_path, require_target=True)
        seg = run_segmentation(df, selected_k=max(2, min(8, k)))
        seg["ready"] = True
        return seg


ml_service = MLService()
