"""Rule-based retention recommendation engine for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, List


def generate_recommendations(
    customer: Dict[str, Any],
    churn_probability: float,
    shap_factors: List[Dict[str, Any]] | None = None,
) -> List[Dict[str, str]]:
    """Generate transparent, rule-based retention actions with rationale and priority.

    Recommendations do not guarantee retention; they guide proactive outreach.
    """
    recs: List[Dict[str, str]] = []
    tenure = float(customer.get("tenure", 0))
    monthly = float(customer.get("MonthlyCharges", 0))
    contract = str(customer.get("Contract", "")).strip().lower()
    tech_support = str(customer.get("TechSupport", "")).strip().lower()
    online_security = str(customer.get("OnlineSecurity", "")).strip().lower()
    payment = str(customer.get("PaymentMethod", "")).strip().lower()

    if contract == "month-to-month":
        recs.append(
            {
                "action": "Offer a discounted 1-year or 2-year contract upgrade.",
                "reason": "Month-to-month contracts typically carry higher flexibility to churn.",
                "priority": "High" if churn_probability >= 0.6 else "Medium",
            }
        )

    if monthly >= 75:
        recs.append(
            {
                "action": "Review pricing tier or offer a targeted loyalty discount/bundle.",
                "reason": f"Monthly charges (${monthly:.2f}) are relatively high compared to typical plans.",
                "priority": "High" if churn_probability >= 0.6 else "Medium",
            }
        )

    if tenure < 12:
        recs.append(
            {
                "action": "Provide proactive onboarding check-in and early-tenure support.",
                "reason": f"Customer tenure ({int(tenure)} months) is in the early-stage window.",
                "priority": "High" if churn_probability >= 0.5 else "Medium",
            }
        )
    elif tenure >= 36:
        recs.append(
            {
                "action": "Recognize loyalty with an appreciation perk or renewal benefit.",
                "reason": f"Long-tenured customer ({int(tenure)} months) represents high lifetime value.",
                "priority": "Low",
            }
        )

    if tech_support == "no":
        recs.append(
            {
                "action": "Offer complimentary or trial Tech Support assistance.",
                "reason": "Customer does not currently subscribe to Tech Support.",
                "priority": "Medium",
            }
        )

    if online_security == "no":
        recs.append(
            {
                "action": "Recommend adding Online Security as part of a protection bundle.",
                "reason": "Customer lacks Online Security coverage, which correlates with lower stickiness.",
                "priority": "Low",
            }
        )

    if "electronic check" in payment:
        recs.append(
            {
                "action": "Encourage switching to automatic bank transfer or credit card billing.",
                "reason": "Electronic check payments require manual effort and show higher churn risk.",
                "priority": "Low",
            }
        )

    if not recs:
        recs.append(
            {
                "action": "Maintain standard engagement and quarterly satisfaction check-in.",
                "reason": "No immediate rule-based risk triggers detected.",
                "priority": "Low",
            }
        )

    if shap_factors:
        top_risk = next((f for f in shap_factors if f.get("direction") == "Increases Churn Risk"), None)
        if top_risk:
            recs[0]["reason"] += f" Top model driver: {top_risk['feature']}."

    return recs
