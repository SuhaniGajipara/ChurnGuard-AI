"""Model training, comparison, selection, and persistence for ChurnGuard AI."""
from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeClassifier

from ml.data_loader import load_dataset, summarize_dataset
from ml.evaluate import evaluate_model
from ml.preprocessing import analyze_class_imbalance, build_feature_pipeline, split_data

try:
    from xgboost import XGBClassifier
    HAS_XGBOOST = True
except ImportError:
    HAS_XGBOOST = False

try:
    from imblearn.over_sampling import SMOTE
    from imblearn.pipeline import Pipeline as ImbPipeline
    HAS_IMBLEARN = True
except ImportError:
    HAS_IMBLEARN = False

MODEL_DIR = Path("ml/models")
BEST_MODEL_PATH = MODEL_DIR / "best_churn_model.joblib"
METADATA_PATH = MODEL_DIR / "model_metadata.json"


def _build_candidate_models(random_state: int = 42) -> Dict[str, Any]:
    models: Dict[str, Any] = {
        "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced", random_state=random_state),
        "Decision Tree": DecisionTreeClassifier(max_depth=6, class_weight="balanced", random_state=random_state),
        "Random Forest": RandomForestClassifier(
            n_estimators=200, max_depth=10, class_weight="balanced", random_state=random_state, n_jobs=-1
        ),
    }
    if HAS_XGBOOST:
        models["XGBoost"] = XGBClassifier(
            n_estimators=200,
            max_depth=5,
            learning_rate=0.05,
            subsample=0.8,
            colsample_bytree=0.8,
            eval_metric="logloss",
            random_state=random_state,
            n_jobs=-1,
        )
    return models


def train_and_evaluate(
    data_path: Optional[str | Path] = None,
    use_smote: bool = True,
    model_dir: Optional[str | Path] = None,
    random_state: int = 42,
) -> Dict[str, Any]:
    """Train all candidate models, evaluate on stratified hold-out set, and save the best pipeline."""
    out_dir = Path(model_dir) if model_dir else MODEL_DIR
    out_dir.mkdir(parents=True, exist_ok=True)

    df = load_dataset(data_path, require_target=True)
    X_train, X_test, y_train, y_test = split_data(df, test_size=0.2, random_state=random_state)
    imbalance = analyze_class_imbalance(y_train)
    dataset_summary = summarize_dataset(df)

    candidates = _build_candidate_models(random_state=random_state)
    results: Dict[str, Dict[str, Any]] = {}
    fitted_pipelines: Dict[str, Any] = {}

    for name, estimator in candidates.items():
        feat_pipe = build_feature_pipeline()
        if use_smote and HAS_IMBLEARN:
            pipeline = ImbPipeline(
                steps=[
                    ("feature_engineering", feat_pipe.named_steps["feature_engineering"]),
                    ("preprocessor", feat_pipe.named_steps["preprocessor"]),
                    ("smote", SMOTE(random_state=random_state)),
                    ("model", estimator),
                ]
            )
        else:
            pipeline = Pipeline(
                steps=[
                    ("feature_engineering", feat_pipe.named_steps["feature_engineering"]),
                    ("preprocessor", feat_pipe.named_steps["preprocessor"]),
                    ("model", estimator),
                ]
            )

        pipeline.fit(X_train, y_train)
        y_pred = pipeline.predict(X_test)
        y_proba = pipeline.predict_proba(X_test)[:, 1]
        metrics = evaluate_model(y_test, y_pred, y_proba)
        results[name] = metrics
        fitted_pipelines[name] = pipeline

    # Select best model by combined ROC-AUC (60%) + F1-score (40%) rather than accuracy alone
    best_name = max(
        results.keys(),
        key=lambda n: 0.6 * results[n]["roc_auc"] + 0.4 * results[n]["f1_score"],
    )
    best_pipeline = fitted_pipelines[best_name]
    version = datetime.now(timezone.utc).strftime("v%Y%m%d.%H%M%S")

    model_path = out_dir / "best_churn_model.joblib"
    metadata_path = out_dir / "model_metadata.json"

    joblib.dump(best_pipeline, model_path)

    metadata = {
        "model_name": best_name,
        "model_version": version,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset_version": str(data_path or "data/WA_Fn-UseC_-Telco-Customer-Churn.csv"),
        "dataset_rows": dataset_summary["rows"],
        "class_imbalance": imbalance,
        "smote_applied_on_train": bool(use_smote and HAS_IMBLEARN),
        "selection_criterion": "0.6 * ROC-AUC + 0.4 * F1-score",
        "best_metrics": results[best_name],
        "model_comparison": results,
    }
    metadata_path.write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata


if __name__ == "__main__":
    meta = train_and_evaluate()
    print(f"Best model: {meta['model_name']} ({meta['model_version']})")
    print(f"ROC-AUC: {meta['best_metrics']['roc_auc']} | F1: {meta['best_metrics']['f1_score']}")
