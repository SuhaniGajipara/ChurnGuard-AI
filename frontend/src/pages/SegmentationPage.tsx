import React, { useEffect, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { getSegments } from '../services/api';
import { ChartSkeleton, ColdStartBanner, KpiSkeletonGrid } from '../components/Skeleton';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#a78bfa'];

export default function SegmentationPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [slowLoad, setSlowLoad] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => { if (active) setSlowLoad(true); }, 3000);
    getSegments(4)
      .then((res) => { if (active) setData(res); })
      .catch(() => { if (active) setError('Unable to load segmentation data from backend.'); })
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
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Customer Segmentation (K-Means)</h1>
          <p className="text-sm text-slate-500">Loading cluster statistics and PCA projection…</p>
        </div>
        {slowLoad && <ColdStartBanner />}
        <KpiSkeletonGrid count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="card border-rose-200 bg-rose-50 text-rose-700 text-sm">{error}</div>;
  }

  if (!data?.ready) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Customer Segmentation</h1>
        <div className="card text-slate-500 text-sm">
          {data?.message || 'Dataset required to run K-Means segmentation.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Customer Segmentation (K-Means)</h1>
          <p className="text-sm text-slate-500">
            Silhouette Score: <strong className="text-blue-600">{data.silhouette_score}</strong> | k = {data.k}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.segments.map((s: any, idx: number) => (
          <div key={s.cluster_id} className="card space-y-1">
            <p className="text-xs font-semibold uppercase" style={{ color: COLORS[idx % COLORS.length] }}>{s.name}</p>
            <p className="text-2xl font-bold text-[#0f1c3f]">{s.customer_count}</p>
            <p className="text-xs text-slate-500">Avg Tenure: {s.avg_tenure}m | Monthly: ${s.avg_monthly_charges}</p>
            <p className="text-xs text-slate-500">Churn Rate: {(s.churn_rate * 100).toFixed(1)}%</p>
            <p className="text-xs text-slate-400">Top Contract: {s.common_contract}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card h-80">
          <h2 className="font-semibold text-[#0f1c3f] mb-4">Elbow Method (Inertia vs k)</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={data.elbow}>
              <XAxis dataKey="k" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
              <Line type="monotone" dataKey="inertia" stroke="#2563eb" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card h-80">
          <h2 className="font-semibold text-[#0f1c3f] mb-4">PCA 2D Cluster Projection</h2>
          <ResponsiveContainer width="100%" height="85%">
            <ScatterChart>
              <XAxis type="number" dataKey="x" name="PC1" stroke="#64748b" />
              <YAxis type="number" dataKey="y" name="PC2" stroke="#64748b" />
              <Tooltip contentStyle={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }} />
              {data.segments.map((seg: any, idx: number) => (
                <Scatter
                  key={seg.cluster_id}
                  name={seg.name}
                  data={data.pca_points.filter((p: any) => p.cluster_id === seg.cluster_id)}
                  fill={COLORS[idx % COLORS.length]}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
