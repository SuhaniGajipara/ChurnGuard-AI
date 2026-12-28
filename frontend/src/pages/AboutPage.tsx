import React from 'react';

export default function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-bold text-[#0f1c3f]">About ChurnGuard AI</h1>

      <div className="card space-y-3 text-sm text-slate-600 leading-relaxed">
        <h2 className="text-base font-semibold text-blue-600">Problem Statement &amp; Objective</h2>
        <p>
          Customer churn directly impacts recurring revenue for subscription businesses. ChurnGuard AI is an
          end-to-end Data Science &amp; Full-Stack SaaS platform designed to predict customer churn probability,
          explain individual risk factors with SHAP, segment customers with K-Means clustering, and recommend
          proactive retention actions.
        </p>
      </div>

      <div className="card space-y-3 text-sm text-slate-600">
        <h2 className="text-base font-semibold text-blue-600">Technology Stack</h2>
        <ul className="list-disc list-inside space-y-1">
          <li><strong>Frontend:</strong> React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, React Router, Axios</li>
          <li><strong>Backend:</strong> Python 3.11+, FastAPI, Pydantic, SQLAlchemy ORM, Uvicorn</li>
          <li><strong>Machine Learning:</strong> Pandas, NumPy, Scikit-learn, XGBoost, Imbalanced-learn (SMOTE on train only), SHAP, Joblib</li>
          <li><strong>Database:</strong> PostgreSQL (Neon/Supabase compatible) with SQLite fallback for quick local dev</li>
        </ul>
      </div>

      <div className="card space-y-2 text-sm text-slate-600">
        <h2 className="text-base font-semibold text-blue-600">Limitations &amp; Responsible AI</h2>
        <p>
          Churn probabilities are statistical estimates, not guarantees. Risk thresholds (Low &lt; 30%, Medium 30–60%,
          High &gt; 60%) are configurable business-defined rules. Recommendations guide retention teams and do not
          guarantee customer retention.
        </p>
      </div>
    </div>
  );
}
