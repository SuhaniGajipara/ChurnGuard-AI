"""Reusable Pandas-based analytics service for ChurnGuard AI Customer Analytics."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd

from ml.data_loader import load_dataset

# Exactly which service columns are included in the subscribed services count
SERVICE_COUNT_COLUMNS: List[str] = [
    "PhoneService",
    "OnlineSecurity",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
]

TENURE_BINS = [-1, 12, 24, 36, 48, 60, 72]
TENURE_LABELS = ["0-12m", "13-24m", "25-36m", "37-48m", "49-60m", "61-72m"]

CHARGE_BINS = [-0.01, 30, 60, 90, float("inf")]
CHARGE_LABELS = ["Below $30", "$30-$60", "$60-$90", "Above $90"]

LOW_SAMPLE_THRESHOLD = 30


def _prepare_dataframe(
    data_path: str,
    contract: Optional[str] = None,
    internet_service: Optional[str] = None,
    tenure_group: Optional[str] = None,
) -> pd.DataFrame:
    df = load_dataset(data_path, require_target=True).copy()

    # Ensure valid tenure & MonthlyCharges numeric values
    df["tenure"] = pd.to_numeric(df["tenure"], errors="coerce")
    df["MonthlyCharges"] = pd.to_numeric(df["MonthlyCharges"], errors="coerce")
    df = df.dropna(subset=["tenure", "MonthlyCharges", "Churn"])

    # Assign mutually exclusive tenure buckets
    df["tenure_group"] = pd.cut(
        df["tenure"].clip(lower=0, upper=72),
        bins=TENURE_BINS,
        labels=TENURE_LABELS,
    ).astype(str)

    # Assign mutually exclusive monthly charge buckets
    df["charge_group"] = pd.cut(
        df["MonthlyCharges"],
        bins=CHARGE_BINS,
        labels=CHARGE_LABELS,
    ).astype(str)

    # Number of subscribed services
    service_count = np.zeros(len(df), dtype=int)
    for col in SERVICE_COUNT_COLUMNS:
        if col in df.columns:
            service_count += (df[col].astype(str).str.strip().str.lower() == "yes").astype(int)
    df["service_count"] = service_count

    # Apply global filters consistently
    if contract and contract != "All":
        df = df[df["Contract"].astype(str).str.strip().str.lower() == contract.strip().lower()]
    if internet_service and internet_service != "All":
        df = df[
            df["InternetService"].astype(str).str.strip().str.lower()
            == internet_service.strip().lower()
        ]
    if tenure_group and tenure_group != "All":
        df = df[df["tenure_group"] == tenure_group.strip()]

    return df


def _aggregate_group(
    df: pd.DataFrame,
    group_col: str,
    category_order: Optional[List[str]] = None,
    sort_desc: bool = False,
) -> List[Dict[str, Any]]:
    if df.empty or group_col not in df.columns:
        return []

    grouped = (
        df.groupby(group_col, observed=False)["Churn"]
        .agg(total_customers="count", churned_customers="sum")
        .reset_index()
    )
    grouped["retained_customers"] = grouped["total_customers"] - grouped["churned_customers"]
    grouped["churn_rate"] = np.where(
        grouped["total_customers"] > 0,
        (grouped["churned_customers"] / grouped["total_customers"]) * 100.0,
        0.0,
    )

    rows: List[Dict[str, Any]] = []
    for _, r in grouped.iterrows():
        total = int(r["total_customers"])
        churned = int(r["churned_customers"])
        retained = int(r["retained_customers"])
        rate = round(float(r["churn_rate"]), 2)
        rows.append(
            {
                "category": str(r[group_col]),
                "total_customers": total,
                "churned_customers": churned,
                "retained_customers": retained,
                "churn_rate": rate,
                "low_sample": total < LOW_SAMPLE_THRESHOLD,
            }
        )

    if category_order:
        order_map = {c: idx for idx, c in enumerate(category_order)}
        rows.sort(key=lambda item: order_map.get(item["category"], 999))
    elif sort_desc:
        rows.sort(key=lambda item: item["churn_rate"], reverse=True)

    return rows


def get_overview(
    data_path: str,
    contract: Optional[str] = None,
    internet_service: Optional[str] = None,
    tenure_group: Optional[str] = None,
) -> Dict[str, Any]:
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    total = int(len(df))
    churned = int(df["Churn"].sum()) if total > 0 else 0
    retained = total - churned
    churn_rate = round((churned / total) * 100.0, 2) if total > 0 else 0.0
    avg_tenure = round(float(df["tenure"].mean()), 1) if total > 0 else 0.0

    return {
        "total_customers": total,
        "churned_customers": churned,
        "retained_customers": retained,
        "churn_rate": churn_rate,
        "avg_tenure": avg_tenure,
        "service_count_columns": SERVICE_COUNT_COLUMNS,
        "note": "Historical churn rates are descriptive statistics, not predictions or causal claims.",
    }


def get_churn_by_tenure(data_path: str, contract=None, internet_service=None, tenure_group=None):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(df, "tenure_group", category_order=TENURE_LABELS)


def get_churn_by_contract(data_path: str, contract=None, internet_service=None, tenure_group=None):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(
        df, "Contract", category_order=["Month-to-month", "One year", "Two year"]
    )


def get_churn_by_payment(data_path: str, contract=None, internet_service=None, tenure_group=None):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(df, "PaymentMethod", sort_desc=True)


def get_churn_by_internet_service(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(df, "InternetService", category_order=["Fiber optic", "DSL", "No"])


def get_churn_by_tech_support(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(
        df, "TechSupport", category_order=["No", "Yes", "No internet service"]
    )


def get_churn_by_online_security(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(
        df, "OnlineSecurity", category_order=["No", "Yes", "No internet service"]
    )


def get_churn_by_monthly_charges(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(df, "charge_group", category_order=CHARGE_LABELS)


def get_churn_by_paperless_billing(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    return _aggregate_group(df, "PaperlessBilling", category_order=["Yes", "No"])


def get_churn_by_service_count(
    data_path: str, contract=None, internet_service=None, tenure_group=None
):
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    rows = _aggregate_group(df, "service_count")
    rows.sort(key=lambda item: int(float(item["category"])))
    for r in rows:
        count = int(float(r["category"]))
        r["category"] = f"{count} service" if count == 1 else f"{count} services"
    return {
        "columns_included": SERVICE_COUNT_COLUMNS,
        "data": rows,
    }


def get_business_insights(
    data_path: str, contract=None, internet_service=None, tenure_group=None
) -> List[Dict[str, Any]]:
    df = _prepare_dataframe(data_path, contract, internet_service, tenure_group)
    if df.empty:
        return [
            {
                "category": "No Data",
                "message": "No customer records match the currently selected filters.",
                "low_sample": True,
            }
        ]

    insights: List[Dict[str, Any]] = []

    def _add_highest_insight(label: str, rows: List[Dict[str, Any]], template: str):
        if not rows:
            return
        top = max(rows, key=lambda r: r["churn_rate"])
        msg = template.format(
            cat=top["category"],
            rate=f"{top['churn_rate']:.1f}%",
            count=f"{top['total_customers']:,}",
        )
        if top["total_customers"] < LOW_SAMPLE_THRESHOLD:
            msg += f" (Low sample warning: only {top['total_customers']} customers in this group.)"
        insights.append(
            {
                "category": label,
                "message": msg,
                "low_sample": top["total_customers"] < LOW_SAMPLE_THRESHOLD,
            }
        )

    _add_highest_insight(
        "Tenure Lifecycle",
        _aggregate_group(df, "tenure_group", category_order=TENURE_LABELS),
        "The highest historical churn rate is observed in the {cat} tenure group at {rate} ({count} customers).",
    )
    _add_highest_insight(
        "Payment Method",
        _aggregate_group(df, "PaymentMethod", sort_desc=True),
        "Customers using {cat} show the highest observed churn rate at {rate} ({count} customers).",
    )
    _add_highest_insight(
        "Contract Type",
        _aggregate_group(df, "Contract"),
        "The {cat} contract group shows the highest historical churn rate at {rate} ({count} customers).",
    )
    _add_highest_insight(
        "Tech Support",
        _aggregate_group(df, "TechSupport"),
        "Customers with Tech Support status '{cat}' show a churn rate of {rate} ({count} customers).",
    )
    _add_highest_insight(
        "Monthly Charges",
        _aggregate_group(df, "charge_group", category_order=CHARGE_LABELS),
        "The {cat} monthly charge bracket shows the highest churn rate at {rate} ({count} customers).",
    )

    return insights
