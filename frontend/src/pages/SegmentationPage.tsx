import React, { useEffect, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { getSegments } from '../services/api';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#f43f5e', '#a78bfa'];

export default function SegmentationPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    getSegments(4).then(setData).catch(() => {});
  }, []);

  if (!data?.ready) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Customer Segmentation</h1>
        <div className="card text-slate-400 text-sm">
          {data?.message || 'Dataset required to run K-Means segmentation.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customer Segmentation (K-Means)</h1>
          <p className="text-sm text-slate-400">Silhouette Score: <strong className="text-sky-400">{data.silhouette_score}</strong> | k = {data.k}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.segments.map((s: any, idx: number) => (
          <div key={s.cluster_id} className="card space-y-1">
            <p className="text-xs font-semibold uppercase" style={{ color: COLORS[idx % COLORS.length] }}>{s.name}</p>
            <p className="text-2xl font-bold">{s.customer_count}</p>
            <p className="text-xs text-slate-400">Avg Tenure: {s.avg_tenure}m | Monthly: ${s.avg_monthly_charges}</p>
            <p className="text-xs text-slate-400">Churn Rate: {(s.churn_rate * 100).toFixed(1)}%</p>
            <p className="text-xs text-slate-500">Top Contract: {s.common_contract}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card h-80">
          <h2 className="font-semibold mb-4">Elbow Method (Inertia vs k)</h2>
          <ResponsiveContainer width="100%" height="85%">
            <LineChart data={data.elbow}>
              <XAxis dataKey="k" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155' }} />
              <Line type="monotone" dataKey="inertia" stroke="#0ea5e9" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card h-80">
          <h2 className="font-semibold mb-4">PCA 2D Cluster Projection</h2>
          <ResponsiveContainer width="100%" height="85%">
            <ScatterChart>
              <XAxis type="number" dataKey="x" name="PC1" stroke="#94a3b8" />
              <YAxis type="number" dataKey="y" name="PC2" stroke="#94a3b8" />
              <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155' }} />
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
