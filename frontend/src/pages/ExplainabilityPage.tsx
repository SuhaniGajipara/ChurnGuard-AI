import React, { useEffect, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getModelPerformance } from '../services/api';

export default function ExplainabilityPage() {
  const [perf, setPerf] = useState<any>(null);

  useEffect(() => {
    getModelPerformance().then(setPerf).catch(() => {});
  }, []);

  if (!perf?.ready) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Explainable AI (SHAP)</h1>
        <div className="card text-slate-400 text-sm">
          Train the model first (`python -m ml.train`) to inspect global feature importance and SHAP explanations.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Explainable AI (SHAP)</h1>
        <p className="text-sm text-slate-400">
          Global feature importance for active model <strong className="text-sky-400">{perf.model_name}</strong> ({perf.model_version}).
          For individual customer SHAP explanations, run a prediction on the Churn Prediction page.
        </p>
      </div>

      <div className="card h-96">
        <h2 className="font-semibold mb-4">Top Global Churn Drivers</h2>
        <ResponsiveContainer width="100%" height="88%">
          <BarChart data={perf.global_feature_importance} layout="vertical">
            <XAxis type="number" stroke="#94a3b8" tickFormatter={(v) => `${(v * 100).toFixed(1)}%`} />
            <YAxis type="category" dataKey="feature" stroke="#94a3b8" width={180} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155' }} />
            <Bar dataKey="importance" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
