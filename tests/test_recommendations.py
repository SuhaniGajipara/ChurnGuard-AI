from ml.predict import classify_risk
from ml.recommendation_engine import generate_recommendations


def test_classify_risk_thresholds():
    assert classify_risk(0.15) == "Low Risk"
    assert classify_risk(0.45) == "Medium Risk"
    assert classify_risk(0.75) == "High Risk"


def test_generate_recommendations_high_risk():
    customer = {
        "tenure": 3,
        "MonthlyCharges": 95.0,
        "Contract": "Month-to-month",
        "TechSupport": "No",
        "OnlineSecurity": "No",
        "PaymentMethod": "Electronic check",
    }
    recs = generate_recommendations(customer, churn_probability=0.82)
    assert len(recs) >= 3
    assert any(r["priority"] == "High" for r in recs)
