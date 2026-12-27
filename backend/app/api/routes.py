"""FastAPI route definitions for ChurnGuard AI."""
from __future__ import annotations

import io
import uuid
from typing import Optional

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.database.session import get_db
from backend.app.models.db_models import Customer, Prediction, Recommendation
from backend.app.schemas.schemas import CustomerPredictionRequest
from backend.app.services import analytics_service
from backend.app.services.ml_service import ml_service
from ml.data_loader import load_dataset, validate_columns

router = APIRouter()


@router.get("/health")
def health_check():
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "model_ready": ml_service.is_model_ready,
        "dataset_ready": ml_service.is_dataset_ready,
    }


@router.get("/model-info")
def get_model_info():
    return ml_service.get_model_info()


@router.get("/model-performance")
def get_model_performance():
    return ml_service.get_model_performance()


@router.get("/analytics")
def get_analytics():
    return ml_service.get_analytics()


def _ensure_dataset_ready():
    if not ml_service.is_dataset_ready:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found at '{settings.data_path}'.",
        )


@router.get("/analytics/overview")
def analytics_overview(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_overview(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-tenure")
def analytics_churn_by_tenure(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_tenure(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-contract")
def analytics_churn_by_contract(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_contract(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-payment")
def analytics_churn_by_payment(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_payment(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-internet-service")
def analytics_churn_by_internet_service(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_internet_service(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-tech-support")
def analytics_churn_by_tech_support(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_tech_support(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-online-security")
def analytics_churn_by_online_security(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_online_security(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-monthly-charges")
def analytics_churn_by_monthly_charges(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_monthly_charges(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-paperless-billing")
def analytics_churn_by_paperless_billing(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_paperless_billing(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/churn-by-service-count")
def analytics_churn_by_service_count(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_churn_by_service_count(settings.data_path, contract, internet_service, tenure_group)


@router.get("/analytics/business-insights")
def analytics_business_insights(
    contract: Optional[str] = Query(default=None),
    internet_service: Optional[str] = Query(default=None),
    tenure_group: Optional[str] = Query(default=None),
):
    _ensure_dataset_ready()
    return analytics_service.get_business_insights(settings.data_path, contract, internet_service, tenure_group)


@router.get("/segments")
def get_segments(k: int = Query(default=4, ge=2, le=8)):
    return ml_service.get_segments(k=k)


@router.post("/predict")
def predict_churn(payload: CustomerPredictionRequest, db: Session = Depends(get_db)):
    data = payload.model_dump()
    cust_id = data.get("customerID") or f"CUST-{uuid.uuid4().hex[:8].upper()}"
    data["customerID"] = cust_id

    try:
        result = ml_service.predict_one(data)
    except RuntimeError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    # Upsert customer record
    customer = db.query(Customer).filter(Customer.customer_id == cust_id).first()
    if not customer:
        customer = Customer(
            customer_id=cust_id,
            tenure=data["tenure"],
            phone_service=data["PhoneService"],
            internet_service=data["InternetService"],
            online_security=data["OnlineSecurity"],
            device_protection=data["DeviceProtection"],
            tech_support=data["TechSupport"],
            streaming_tv=data["StreamingTV"],
            streaming_movies=data["StreamingMovies"],
            contract=data["Contract"],
            paperless_billing=data["PaperlessBilling"],
            payment_method=data["PaymentMethod"],
            monthly_charges=data["MonthlyCharges"],
            total_charges=data["TotalCharges"],
        )
        db.add(customer)
        db.flush()

    pred_row = Prediction(
        customer_id=cust_id,
        churn_probability=result["churn_probability"],
        prediction=result["prediction"],
        risk_level=result["risk_level"],
        model_name=result["model_name"],
        model_version=result["model_version"],
        shap_summary=result["contributing_factors"],
        input_payload=data,
    )
    db.add(pred_row)
    db.flush()

    for rec in result["recommendations"]:
        db.add(
            Recommendation(
                prediction_id=pred_row.id,
                customer_id=cust_id,
                action=rec["action"],
                reason=rec["reason"],
                priority=rec["priority"],
            )
        )

    db.commit()
    result["prediction_id"] = pred_row.id
    result["customer_id"] = cust_id
    return result


@router.post("/predict/batch")
async def predict_batch_csv(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")

    content = await file.read()
    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds {settings.max_upload_size_mb} MB limit.")

    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {exc}") from exc

    if len(df) > settings.max_batch_rows:
        raise HTTPException(status_code=400, detail=f"CSV exceeds max row limit ({settings.max_batch_rows}).")

    valid, missing = validate_columns(df, require_target=False)
    if not valid:
        raise HTTPException(status_code=400, detail=f"Missing required columns: {', '.join(missing)}")

    try:
        results = ml_service.predict_dataframe(df)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    high_risk = sum(1 for r in results if r["risk_level"] == "High Risk")
    return {
        "total_rows": len(results),
        "high_risk_count": high_risk,
        "predictions": results,
    }


@router.get("/predictions")
def list_predictions(limit: int = Query(default=50, ge=1, le=200), db: Session = Depends(get_db)):
    rows = db.query(Prediction).order_by(Prediction.created_at.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "customer_id": r.customer_id,
            "churn_probability": r.churn_probability,
            "churn_probability_pct": round(r.churn_probability * 100, 2),
            "prediction": r.prediction,
            "risk_level": r.risk_level,
            "model_name": r.model_name,
            "model_version": r.model_version,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.get("/predictions/{prediction_id}")
def get_prediction(prediction_id: int, db: Session = Depends(get_db)):
    row = db.query(Prediction).filter(Prediction.id == prediction_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Prediction not found.")
    recs = [
        {"action": rec.action, "reason": rec.reason, "priority": rec.priority}
        for rec in row.recommendations
    ]
    return {
        "id": row.id,
        "customer_id": row.customer_id,
        "churn_probability": row.churn_probability,
        "churn_probability_pct": round(row.churn_probability * 100, 2),
        "prediction": row.prediction,
        "risk_level": row.risk_level,
        "model_name": row.model_name,
        "model_version": row.model_version,
        "contributing_factors": row.shap_summary or [],
        "recommendations": recs,
        "input_payload": row.input_payload or {},
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }


@router.get("/recommendations")
def list_recommendations(
    priority: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    q = db.query(Recommendation).order_by(Recommendation.created_at.desc())
    if priority:
        q = q.filter(Recommendation.priority == priority)
    rows = q.limit(limit).all()
    return [
        {
            "id": r.id,
            "prediction_id": r.prediction_id,
            "customer_id": r.customer_id,
            "action": r.action,
            "reason": r.reason,
            "priority": r.priority,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@router.get("/customers")
def list_customers(
    search: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(Customer).order_by(Customer.created_at.desc())
    if search:
        q = q.filter(Customer.customer_id.ilike(f"%{search}%"))
    rows = q.limit(limit).all()
    return [
        {
            "customer_id": c.customer_id,
            "tenure": c.tenure,
            "contract": c.contract,
            "internet_service": c.internet_service,
            "monthly_charges": c.monthly_charges,
            "total_charges": c.total_charges,
            "payment_method": c.payment_method,
            "prediction_count": len(c.predictions),
            "latest_risk": c.predictions[-1].risk_level if c.predictions else "Unscored",
        }
        for c in rows
    ]


@router.get("/dataset/customers")
def list_dataset_customers(
    search: Optional[str] = Query(default=None),
    churn: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
):
    if not ml_service.is_dataset_ready:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dataset not found at '{settings.data_path}'.",
        )
    df = load_dataset(settings.data_path, require_target=True)
    if search:
        s = search.strip().lower()
        if "customerID" in df.columns:
            df = df[df["customerID"].astype(str).str.lower().str.contains(s, na=False)]
    if churn in ("Yes", "No"):
        target_val = 1 if churn == "Yes" else 0
        df = df[df["Churn"] == target_val]

    total = int(len(df))
    start = (page - 1) * page_size
    end = start + page_size
    slice_df = df.iloc[start:end]

    records = []
    for _, row in slice_df.iterrows():
        records.append(
            {
                "customer_id": str(row.get("customerID", "")),
                "tenure": int(row.get("tenure", 0)),
                "contract": str(row.get("Contract", "")),
                "internet_service": str(row.get("InternetService", "")),
                "payment_method": str(row.get("PaymentMethod", "")),
                "monthly_charges": round(float(row.get("MonthlyCharges", 0.0)), 2),
                "total_charges": round(float(row.get("TotalCharges", 0.0)), 2),
                "churn": "Yes" if int(row.get("Churn", 0)) == 1 else "No",
            }
        )

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "records": records,
    }


@router.get("/customers/{customer_id}")
def get_customer(customer_id: str, db: Session = Depends(get_db)):
    c = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found.")
    return {
        "customer_id": c.customer_id,
        "tenure": c.tenure,
        "contract": c.contract,
        "internet_service": c.internet_service,
        "online_security": c.online_security,
        "tech_support": c.tech_support,
        "monthly_charges": c.monthly_charges,
        "total_charges": c.total_charges,
        "payment_method": c.payment_method,
        "predictions": [
            {
                "id": p.id,
                "churn_probability_pct": round(p.churn_probability * 100, 2),
                "risk_level": p.risk_level,
                "model_version": p.model_version,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in c.predictions
        ],
    }
