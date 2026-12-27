import React, { useEffect, useState } from 'react';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingDown, UserCheck, UserMinus, Users } from 'lucide-react';
import { getAnalytics, getHealth, getPredictions } from '../services/api';

export default function DashboardPage() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getHealth(), getAnalytics(), getPredictions()])
      .then(([h, a, p]) => {
        setHealth(h);
        setAnalytics(a);
        setPredictions(p);
      })
      .catch(() => setError('Unable to reach backend API at localhost:8000.'));
  }, []);

  if (error) {
    return <div className="card border-amber-300 bg-amber-50 text-amber-800">{error}</div>;
  }

  const summary = analytics?.summary;
  const highRiskCount = predictions.filter((p) => p.risk_level === 'High Risk').length;
  const pieData = summary
    ? [
        { name: 'Stayed', value: summary.active_count },
        { name: 'Churned', value: summary.churned_count },
      ]
    : [];

  const kpis = [
    {
      label: 'Total Customers',
      value: summary ? summary.rows.toLocaleString() : '—',
      icon: Users,
      bg: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Churned Customers',
      value: summary ? summary.churned_count.toLocaleString() : '—',
      icon: UserMinus,
      bg: 'bg-rose-50 text-rose-500',
    },
    {
      label: 'Active Customers',
      value: summary ? summary.active_count.toLocaleString() : '—',
      icon: UserCheck,
      bg: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Churn Rate',
      value: summary ? `${(summary.churn_rate * 100).toFixed(1)}%` : '—',
      icon: TrendingDown,
      bg: 'bg-purple-50 text-purple-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Welcome back, Analyst!</h1>
          <p className="text-sm text-slate-500">Here&apos;s your live customer churn overview ({highRiskCount} high-risk scored).</p>
        </div>
        <div className="flex gap-2 text-xs font-medium">
          <span className={`px-3 py-1 rounded-full border ${health?.dataset_ready ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
            Dataset: {health?.dataset_ready ? 'Ready' : 'Missing'}
          </span>
          <span className={`px-3 py-1 rounded-full border ${health?.model_ready ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
            Model: {health?.model_ready ? 'Ready' : 'Not Trained'}
          </span>
        </div>
      </div>

      {!analytics?.ready && (
        <div className="card border-amber-200 bg-amber-50 text-amber-800 text-sm">
          {analytics?.message || 'Place WA_Fn-UseC_-Telco-Customer-Churn.csv inside data/ and train the model to populate live analytics.'}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ label, value, icon: Icon, bg }) => (
          <div key={label} className="card flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${bg}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-[#0f1c3f] mt-0.5">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {analytics?.ready && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-80">
            <h2 className="font-semibold text-[#0f1c3f] mb-4">Churn Distribution</h2>
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={92} paddingAngle={4}>
                  <Cell fill="#2563eb" />
                  <Cell fill="#7c3aed" />
                </Pie>
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card h-80">
            <h2 className="font-semibold text-[#0f1c3f] mb-4">Churn Rate by Contract Type</h2>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={analytics.by_contract}>
                <XAxis dataKey="Contract" stroke="#64748b" />
                <YAxis stroke="#64748b" tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
                <Bar dataKey="churn_rate" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
