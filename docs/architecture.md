# ChurnGuard AI Architecture

```text
React + TypeScript (Vite, Tailwind, Recharts)
        │  Axios REST
        ▼
FastAPI Backend (Pydantic, SQLAlchemy ORM)
        ├── ML Pipeline (`ml/`)
        │   ├── data_loader.py       (validation, cleaning, summary)
        │   ├── feature_engineering.py (TelcoFeatureEngineer)
        │   ├── preprocessing.py     (ColumnTransformer, stratified split)
        │   ├── train.py             (LR, DT, RF, XGBoost + SMOTE on train)
        │   ├── evaluate.py          (Accuracy, Precision, Recall, F1, ROC-AUC, PR-AUC)
        │   ├── predict.py           (single & batch scoring)
        │   ├── explainability.py    (SHAP TreeExplainer & feature importance)
        │   ├── segmentation.py      (K-Means, Elbow, Silhouette, PCA 2D)
        │   └── recommendation_engine.py (rule-based retention actions)
        └── Database (PostgreSQL via SQLAlchemy; SQLite fallback)
            ├── customers
            ├── predictions
            ├── recommendations
            ├── model_versions
            └── customer_segments
```
