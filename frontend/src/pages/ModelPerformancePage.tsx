import React, { useEffect, useState } from 'react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getModelPerformance } from '../services/api';
import { ChartSkeleton, ColdStartBanner } from '../components/Skeleton';

export default function ModelPerformancePage() {
  const [perf, setPerf] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { if (active) setSlowLoad(true); }, 3000);
    getModelPerformance()
      .then((res) => { if (active) setPerf(res); })
      .catch(() => { if (active) setError('Unable to load model performance metrics from backend.'); })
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
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Model Performance &amp; Comparison</h1>
          <p className="text-sm text-slate-500">Loading evaluation metrics and curves…</p>
        </div>
        {slowLoad && <ColdStartBanner />}
        <ChartSkeleton height="h-80" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton height="h-72" />
          <ChartSkeleton height="h-72" />
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="card border-rose-200 bg-rose-50 text-rose-700 text-sm">{error}</div>;
  }

  if (!perf?.ready) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Model Performance</h1>
        <div className="card text-slate-500 text-sm">
          No trained model metrics available yet. Run `python -m ml.train` after placing the dataset in `data/`.
        </div>
      </div>
    );
  }

  const comparison = Object.entries(perf.model_comparison || {}).map(([name, m]: [string, any]) => ({
    name,
    accuracy: m.accuracy,
    precision: m.precision,
    recall: m.recall,
    f1_score: m.f1_score,
    roc_auc: m.roc_auc,
    pr_auc: m.pr_auc,
  }));

  const best = perf.best_metrics || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Model Performance &amp; Comparison</h1>
        <p className="text-sm text-slate-500">Best Model: <strong className="text-blue-600">{perf.model_name}</strong> ({perf.model_version})</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Accuracy', val: best.accuracy },
          { label: 'Precision', val: best.precision },
          { label: 'Recall', val: best.recall },
          { label: 'F1-Score', val: best.f1_score },
          { label: 'ROC-AUC', val: best.roc_auc },
          { label: 'PR-AUC', val: best.pr_auc },
        ].map((m) => (
          <div key={m.label} className="card">
            <p className="text-xs font-medium text-slate-500">{m.label}</p>
            <p className="text-xl font-bold text-[#3b5bdb] mt-1">{m.val ?? '—'}</p>
          </div>
        ))}
      </div>

      <div className="card h-80">
        <h2 className="font-semibold text-[#0f1c3f] mb-4">Model Comparison (ROC-AUC vs F1-Score)</h2>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={comparison}>
            <XAxis dataKey="name" stroke="#64748b" />
            <YAxis domain={[0, 1]} stroke="#64748b" />
            <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
            <Bar dataKey="roc_auc" name="ROC-AUC" fill="#2563eb" radius={[6, 6, 0, 0]} />
            <Bar dataKey="f1_score" name="F1-Score" fill="#7c3aed" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card h-72">
          <h2 className="font-semibold text-[#0f1c3f] mb-4">ROC Curve ({perf.model_name})</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={best.roc_curve || []}>
              <XAxis dataKey="x" stroke="#64748b" />
              <YAxis dataKey="y" stroke="#64748b" />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
              <Line type="monotone" dataKey="y" stroke="#2563eb" dot={false} strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card h-72">
          <h2 className="font-semibold text-[#0f1c3f] mb-4">Precision-Recall Curve ({perf.model_name})</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={best.pr_curve || []}>
              <XAxis dataKey="x" stroke="#64748b" />
              <YAxis dataKey="y" stroke="#64748b" />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
              <Line type="monotone" dataKey="y" stroke="#10b981" dot={false} strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
