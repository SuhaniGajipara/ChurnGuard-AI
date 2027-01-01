import React, { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getModelPerformance } from '../services/api';
import { ChartSkeleton, ColdStartBanner } from '../components/Skeleton';

export default function ExplainabilityPage() {
  const [perf, setPerf] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { if (active) setSlowLoad(true); }, 3000);
    getModelPerformance()
      .then((res) => { if (active) setPerf(res); })
      .catch(() => { if (active) setError('Unable to load feature importance data from backend.'); })
      .finally(() => {
        clearTimeout(timer);
        if (active) { setLoading(false); setSlowLoad(false); }
      });
    return () => { active = false; clearTimeout(timer); };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Explainable AI (SHAP)</h1>
          <p className="text-sm text-slate-500">Loading global feature importance…</p>
        </div>
        {slowLoad && <ColdStartBanner />}
        <ChartSkeleton height="h-96" />
      </div>
    );
  }

  if (error) {
    return <div className="card border-rose-200 bg-rose-50 text-rose-700 text-sm">{error}</div>;
  }

  if (!perf?.ready) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Explainable AI (SHAP)</h1>
        <div className="card text-slate-500 text-sm">
          Train the model first (`python -m ml.train`) to inspect global feature importance and SHAP explanations.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Explainable AI (SHAP)</h1>
        <p className="text-sm text-slate-500">
          Global feature importance for active model <strong className="text-blue-600">{perf.model_name}</strong> ({perf.model_version}).
          For individual customer SHAP explanations, run a prediction on the Churn Prediction page.
        </p>
      </div>

      <div className="card h-96">
        <h2 className="font-semibold text-[#0f1c3f] mb-4">Top Global Churn Drivers</h2>
        <ResponsiveContainer width="100%" height="88%">
          <BarChart data={perf.global_feature_importance} layout="vertical">
            <XAxis type="number" stroke="#64748b" tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} />
            <YAxis type="category" dataKey="feature" stroke="#64748b" width={180} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
            <Bar dataKey="importance" fill="#2563eb" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
