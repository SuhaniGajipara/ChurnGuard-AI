"""K-Means customer segmentation with Elbow method, Silhouette score, and PCA for ChurnGuard AI."""
from __future__ import annotations

from typing import Any, Dict, List
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

from ml.feature_engineering import SERVICE_COLUMNS


def _name_cluster(avg_tenure: float, avg_monthly: float, churn_rate: float, overall_tenure: float, overall_monthly: float) -> str:
    """Assign an interpretable segment name strictly from observed cluster statistics."""
    if churn_rate >= 0.38:
        return "At-Risk Customers"
    if avg_tenure >= overall_tenure and churn_rate < 0.20:
        return "Loyal Customers"
    if avg_monthly >= overall_monthly:
        return "High-Value Customers"
    return "Price-Sensitive Customers"


def run_segmentation(df: pd.DataFrame, max_k: int = 6, selected_k: int = 4, random_state: int = 42) -> Dict[str, Any]:
    """Run K-Means clustering, Elbow analysis, Silhouette scoring, and 2D PCA projection."""
    work = df.copy()
    work["num_services"] = sum(
        (work[c].astype(str).str.strip().str.lower() == "yes").astype(int)
        for c in SERVICE_COLUMNS if c in work.columns
    )

    features = ["tenure", "MonthlyCharges", "TotalCharges", "num_services"]
    X = work[features].apply(pd.to_numeric, errors="coerce").fillna(0.0).to_numpy()
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Elbow & Silhouette across k = 2..max_k
    elbow: List[Dict[str, Any]] = []
    max_k_eff = min(max_k, max(2, len(work) - 1))
    sample_idx = np.random.RandomState(random_state).choice(
        len(X_scaled), size=min(1000, len(X_scaled)), replace=False
    )
    for k in range(2, max_k_eff + 1):
        km = KMeans(n_clusters=k, random_state=random_state, n_init=10)
        labels_k = km.fit_predict(X_scaled)
        sil = float(silhouette_score(X_scaled[sample_idx], labels_k[sample_idx]))
        elbow.append({"k": k, "inertia": round(float(km.inertia_), 2), "silhouette": round(sil, 4)})

    k_final = min(selected_k, max_k_eff)
    km_final = KMeans(n_clusters=k_final, random_state=random_state, n_init=10)
    labels = km_final.fit_predict(X_scaled)
    work["cluster"] = labels

    final_sil = float(silhouette_score(X_scaled[sample_idx], labels[sample_idx]))

    overall_tenure = float(work["tenure"].mean())
    overall_monthly = float(work["MonthlyCharges"].mean())

    has_churn = "Churn" in work.columns
    if has_churn:
        churn_bin = work["Churn"].map({"Yes": 1, "No": 0, 1: 1, 0: 0}).fillna(0)
        work["_churn_bin"] = churn_bin

    segments: List[Dict[str, Any]] = []
    used_names: Dict[str, int] = {}
    cluster_name_map: Dict[int, str] = {}

    for c_id in sorted(work["cluster"].unique()):
        sub = work[work["cluster"] == c_id]
        avg_t = float(sub["tenure"].mean())
        avg_m = float(sub["MonthlyCharges"].mean())
        c_rate = float(sub["_churn_bin"].mean()) if has_churn else 0.0
        base_name = _name_cluster(avg_t, avg_m, c_rate, overall_tenure, overall_monthly)
        used_names[base_name] = used_names.get(base_name, 0) + 1
        final_name = base_name if used_names[base_name] == 1 else f"{base_name} ({used_names[base_name]})"
        cluster_name_map[int(c_id)] = final_name

        top_contract = str(sub["Contract"].mode().iloc[0]) if "Contract" in sub.columns and not sub["Contract"].mode().empty else "N/A"
        top_internet = str(sub["InternetService"].mode().iloc[0]) if "InternetService" in sub.columns and not sub["InternetService"].mode().empty else "N/A"

        segments.append(
            {
                "cluster_id": int(c_id),
                "name": final_name,
                "customer_count": int(len(sub)),
                "avg_tenure": round(avg_t, 1),
                "avg_monthly_charges": round(avg_m, 2),
                "churn_rate": round(c_rate, 4),
                "common_contract": top_contract,
                "common_internet": top_internet,
            }
        )

    # 2D PCA sample for scatter plot (cap at 500 points for fast rendering)
    pca = PCA(n_components=2, random_state=random_state)
    coords = pca.fit_transform(X_scaled)
    plot_idx = np.random.RandomState(random_state).choice(
        len(coords), size=min(400, len(coords)), replace=False
    )
    pca_points = [
        {
            "x": round(float(coords[i, 0]), 3),
            "y": round(float(coords[i, 1]), 3),
            "cluster_id": int(labels[i]),
            "segment": cluster_name_map[int(labels[i])],
            "tenure": int(work.iloc[i]["tenure"]),
            "monthly_charges": round(float(work.iloc[i]["MonthlyCharges"]), 2),
        }
        for i in plot_idx
    ]

    return {
        "k": k_final,
        "silhouette_score": round(final_sil, 4),
        "elbow": elbow,
        "segments": segments,
        "pca_points": pca_points,
        "explained_variance": [round(float(v), 4) for v in pca.explained_variance_ratio_],
    }
