"""Dataset loading, validation, cleaning, and summary module for ChurnGuard AI."""
from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import pandas as pd
import numpy as np

REQUIRED_FEATURE_COLUMNS: List[str] = [
    "tenure",
    "PhoneService",
    "InternetService",
    "OnlineSecurity",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
    "Contract",
    "PaperlessBilling",
    "PaymentMethod",
    "MonthlyCharges",
    "TotalCharges",
]

OPTIONAL_COLUMNS: List[str] = [
    "customerID",
    "gender",
    "SeniorCitizen",
    "Partner",
    "Dependents",
    "MultipleLines",
    "OnlineBackup",
]

TARGET_COLUMN = "Churn"

DEFAULT_DATA_PATH = Path("data/WA_Fn-UseC_-Telco-Customer-Churn.csv")


def dataset_exists(path: Optional[str | Path] = None) -> bool:
    p = Path(path) if path else DEFAULT_DATA_PATH
    return p.exists() and p.is_file()


def validate_columns(df: pd.DataFrame, require_target: bool = False) -> Tuple[bool, List[str]]:
    missing = [col for col in REQUIRED_FEATURE_COLUMNS if col not in df.columns]
    if require_target and TARGET_COLUMN not in df.columns:
        missing.append(TARGET_COLUMN)
    return len(missing) == 0, missing


def clean_telco_dataframe(df: pd.DataFrame, require_target: bool = True) -> pd.DataFrame:
    """Clean and validate a Telco Customer Churn DataFrame without mutating the input."""
    cleaned = df.copy()
    cleaned.columns = [str(c).strip() for c in cleaned.columns]

    is_valid, missing = validate_columns(cleaned, require_target=require_target)
    if not is_valid:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")

    # Strip whitespace in string columns
    for col in cleaned.select_dtypes(include=["object"]).columns:
        cleaned[col] = cleaned[col].astype(str).str.strip()

    # Convert numeric columns
    cleaned["tenure"] = pd.to_numeric(cleaned["tenure"], errors="coerce")
    cleaned["MonthlyCharges"] = pd.to_numeric(cleaned["MonthlyCharges"], errors="coerce")
    cleaned["TotalCharges"] = pd.to_numeric(
        cleaned["TotalCharges"].replace("", np.nan), errors="coerce"
    )

    # Remove exact duplicates (by customerID if present, otherwise full row)
    if "customerID" in cleaned.columns:
        cleaned = cleaned.drop_duplicates(subset=["customerID"], keep="first")
    else:
        cleaned = cleaned.drop_duplicates(keep="first")

    # Fill missing TotalCharges using tenure * MonthlyCharges when valid
    missing_total = cleaned["TotalCharges"].isna()
    if missing_total.any():
        estimated = (cleaned.loc[missing_total, "tenure"].fillna(0) *
                     cleaned.loc[missing_total, "MonthlyCharges"].fillna(0))
        cleaned.loc[missing_total, "TotalCharges"] = estimated

    # Fill remaining missing numerical values with median
    for col in ["tenure", "MonthlyCharges", "TotalCharges"]:
        if cleaned[col].isna().any():
            median_val = cleaned[col].median()
            cleaned[col] = cleaned[col].fillna(0.0 if pd.isna(median_val) else median_val)

    # Fill missing categorical values with mode or 'Unknown'
    for col in REQUIRED_FEATURE_COLUMNS:
        if col in ["tenure", "MonthlyCharges", "TotalCharges"]:
            continue
        if cleaned[col].isna().any() or (cleaned[col] == "nan").any():
            cleaned[col] = cleaned[col].replace("nan", np.nan)
            mode_vals = cleaned[col].mode(dropna=True)
            fill_val = str(mode_vals.iloc[0]) if not mode_vals.empty else "No"
            cleaned[col] = cleaned[col].fillna(fill_val)

    # Validate target column when required
    if require_target:
        valid_map = {"Yes": 1, "No": 0, "1": 1, "0": 0, 1: 1, 0: 0}
        cleaned[TARGET_COLUMN] = cleaned[TARGET_COLUMN].map(valid_map)
        if cleaned[TARGET_COLUMN].isna().any():
            invalid_count = int(cleaned[TARGET_COLUMN].isna().sum())
            cleaned = cleaned.dropna(subset=[TARGET_COLUMN])
            if cleaned.empty:
                raise ValueError(
                    f"Target column '{TARGET_COLUMN}' contains no valid values (expected Yes/No or 1/0). "
                    f"Found {invalid_count} invalid rows."
                )
        cleaned[TARGET_COLUMN] = cleaned[TARGET_COLUMN].astype(int)

    cleaned = cleaned.reset_index(drop=True)
    return cleaned


def load_dataset(path: Optional[str | Path] = None, require_target: bool = True) -> pd.DataFrame:
    """Load and clean the Telco Customer Churn CSV from disk."""
    csv_path = Path(path) if path else DEFAULT_DATA_PATH
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Dataset not found at '{csv_path}'. "
            "Please download WA_Fn-UseC_-Telco-Customer-Churn.csv from "
            "https://www.kaggle.com/datasets/blastchar/telco-customer-churn "
            "and place it inside the data/ directory."
        )
    raw = pd.read_csv(csv_path)
    return clean_telco_dataframe(raw, require_target=require_target)


def summarize_dataset(df: pd.DataFrame) -> Dict[str, Any]:
    """Generate a summary dictionary for a loaded DataFrame."""
    missing_stats = {col: int(cnt) for col, cnt in df.isna().sum().items() if cnt > 0}
    summary: Dict[str, Any] = {
        "rows": int(len(df)),
        "columns": int(len(df.columns)),
        "column_names": list(df.columns),
        "missing_values": missing_stats,
        "duplicate_rows": int(df.duplicated().sum()),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
    }
    if TARGET_COLUMN in df.columns:
        churn_series = df[TARGET_COLUMN]
        if churn_series.dtype == object:
            churn_count = int((churn_series == "Yes").sum())
        else:
            churn_count = int((churn_series == 1).sum())
        summary["churned_count"] = churn_count
        summary["active_count"] = int(len(df) - churn_count)
        summary["churn_rate"] = round(churn_count / len(df), 4) if len(df) > 0 else 0.0
    return summary
