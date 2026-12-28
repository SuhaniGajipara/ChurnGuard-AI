# ChurnGuard AI

### AI-Powered Customer Churn Prediction & Retention Intelligence Platform  |  [Live Demo]([url](https://churn-guard-ai-lyart.vercel.app/))

A full-stack Data Science & Machine Learning SaaS application built with **React, TypeScript, Tailwind CSS, Recharts, FastAPI, SQLAlchemy, PostgreSQL, Scikit-learn, XGBoost, Imbalanced-learn, and SHAP**.

---

## Features

- **Executive Dashboard** — Live KPIs and charts calculated from dataset and database records.
- **Individual Churn Prediction** — Predict churn probability, risk level, SHAP contributing factors, and retention recommendations.
- **Bulk Churn Prediction** — Upload CSVs, validate schema, score in batch, and download results without overwriting training data.
- **Customer Analytics** — Churn rates by tenure, contract type, payment method, and internet service.
- **Customer Segmentation** — K-Means clustering with Elbow curve, Silhouette score, PCA 2D projection, and data-driven segment names.
- **Explainable AI (SHAP)** — Global feature importance and per-customer factor contributions.
- **Retention Recommendations** — Rule-based, prioritized actions with transparent rationale.
- **Model Performance** — Side-by-side comparison of Logistic Regression, Decision Tree, Random Forest, and XGBoost (ROC-AUC, PR-AUC, F1, ROC/PR curves).
- **Customer Management** — Searchable history of scored customers and past predictions.
- **Responsible AI** — Configurable business risk thresholds (`Low < 30%`, `Medium 30–60%`, `High > 60%`).

---

## Dataset Setup

1. Download **WA_Fn-UseC_-Telco-Customer-Churn.csv** from Kaggle:
   https://www.kaggle.com/datasets/blastchar/telco-customer-churn
2. Place the file inside `data/WA_Fn-UseC_-Telco-Customer-Churn.csv`.

---

## Quick Start (Windows PowerShell)

### 1. Backend & ML Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

### 2. Train & Evaluate Models

```powershell
python -m ml.train
```

This performs a stratified train-test split, applies SMOTE only on training data, compares candidate models, and saves the best fitted pipeline to `ml/models/best_churn_model.joblib` along with `ml/models/model_metadata.json`.

### 3. Run the FastAPI Backend

```powershell
uvicorn backend.app.main:app --reload --port 8000
```

Interactive API docs: http://localhost:8000/docs

### 4. Run the Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## Running Tests

```powershell
pytest tests/
```

---

## Environment Variables

Copy `.env.example` to `.env` and configure `DATABASE_URL` (PostgreSQL for production / Neon / Supabase). If omitted locally, SQLAlchemy defaults to a local SQLite database (`churnguard.db`) for zero-friction setup.
