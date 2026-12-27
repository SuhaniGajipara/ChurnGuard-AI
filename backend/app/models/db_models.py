"""SQLAlchemy ORM models for ChurnGuard AI."""
from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship

from backend.app.database.session import Base


def _utcnow():
    return datetime.now(timezone.utc)


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(64), unique=True, index=True, nullable=False)
    tenure = Column(Integer, nullable=False, default=0)
    phone_service = Column(String(32), default="Yes")
    internet_service = Column(String(32), default="Fiber optic")
    online_security = Column(String(32), default="No")
    device_protection = Column(String(32), default="No")
    tech_support = Column(String(32), default="No")
    streaming_tv = Column(String(32), default="No")
    streaming_movies = Column(String(32), default="No")
    contract = Column(String(32), default="Month-to-month")
    paperless_billing = Column(String(16), default="Yes")
    payment_method = Column(String(64), default="Electronic check")
    monthly_charges = Column(Float, nullable=False, default=0.0)
    total_charges = Column(Float, nullable=False, default=0.0)
    actual_churn = Column(String(8), nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow)

    predictions = relationship("Prediction", back_populates="customer", cascade="all, delete-orphan")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(64), ForeignKey("customers.customer_id"), index=True, nullable=True)
    churn_probability = Column(Float, nullable=False)
    prediction = Column(String(8), nullable=False)
    risk_level = Column(String(32), nullable=False)
    model_name = Column(String(64), nullable=False)
    model_version = Column(String(64), nullable=False)
    shap_summary = Column(JSON, nullable=True)
    input_payload = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow)

    customer = relationship("Customer", back_populates="predictions")
    recommendations = relationship("Recommendation", back_populates="prediction", cascade="all, delete-orphan")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    prediction_id = Column(Integer, ForeignKey("predictions.id"), index=True, nullable=True)
    customer_id = Column(String(64), index=True, nullable=True)
    action = Column(Text, nullable=False)
    reason = Column(Text, nullable=False)
    priority = Column(String(16), nullable=False)
    created_at = Column(DateTime(timezone=True), default=_utcnow)

    prediction = relationship("Prediction", back_populates="recommendations")


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(64), nullable=False)
    version = Column(String(64), unique=True, index=True, nullable=False)
    dataset_version = Column(String(255), nullable=True)
    metrics = Column(JSON, nullable=True)
    trained_at = Column(DateTime(timezone=True), default=_utcnow)


class CustomerSegment(Base):
    __tablename__ = "customer_segments"

    id = Column(Integer, primary_key=True, index=True)
    cluster_id = Column(Integer, nullable=False)
    segment_name = Column(String(64), nullable=False)
    customer_count = Column(Integer, nullable=False, default=0)
    avg_tenure = Column(Float, nullable=False, default=0.0)
    avg_monthly_charges = Column(Float, nullable=False, default=0.0)
    churn_rate = Column(Float, nullable=False, default=0.0)
    common_contract = Column(String(64), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=_utcnow)
