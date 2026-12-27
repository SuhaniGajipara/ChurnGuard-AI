import pandas as pd
from ml.data_loader import clean_telco_dataframe, summarize_dataset, validate_columns
from ml.feature_engineering import TelcoFeatureEngineer


def _sample_df():
    return pd.DataFrame([
        {
            "customerID": "C1",
            "tenure": 12,
            "PhoneService": "Yes",
            "InternetService": "Fiber optic",
            "OnlineSecurity": "No",
            "DeviceProtection": "No",
            "TechSupport": "No",
            "StreamingTV": "Yes",
            "StreamingMovies": "Yes",
            "Contract": "Month-to-month",
            "PaperlessBilling": "Yes",
            "PaymentMethod": "Electronic check",
            "MonthlyCharges": 85.0,
            "TotalCharges": "1020.0",
            "Churn": "Yes",
        },
        {
            "customerID": "C2",
            "tenure": 48,
            "PhoneService": "Yes",
            "InternetService": "DSL",
            "OnlineSecurity": "Yes",
            "DeviceProtection": "Yes",
            "TechSupport": "Yes",
            "StreamingTV": "No",
            "StreamingMovies": "No",
            "Contract": "Two year",
            "PaperlessBilling": "No",
            "PaymentMethod": "Bank transfer (automatic)",
            "MonthlyCharges": 55.0,
            "TotalCharges": " ",
            "Churn": "No",
        },
    ])


def test_validate_and_clean_telco():
    df = _sample_df()
    ok, missing = validate_columns(df, require_target=True)
    assert ok is True
    assert missing == []

    cleaned = clean_telco_dataframe(df, require_target=True)
    assert len(cleaned) == 2
    assert cleaned["TotalCharges"].isna().sum() == 0
    assert set(cleaned["Churn"].unique()) == {0, 1}

    summary = summarize_dataset(cleaned)
    assert summary["rows"] == 2
    assert summary["churned_count"] == 1


def test_feature_engineering_transformer():
    cleaned = clean_telco_dataframe(_sample_df(), require_target=True)
    fe = TelcoFeatureEngineer()
    transformed = fe.fit_transform(cleaned)
    for col in [
        "avg_monthly_spend",
        "num_services",
        "high_monthly_charges",
        "tenure_category",
        "loyalty_category",
        "contract_category",
        "service_usage_profile",
    ]:
        assert col in transformed.columns
