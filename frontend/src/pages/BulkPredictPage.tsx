import React, { useState } from 'react';
import { predictBatchCsv } from '../services/api';

export default function BulkPredictPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await predictBatchCsv(file);
      setData(res);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Batch prediction failed.');
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (!data?.predictions?.length) return;
    const headers = Object.keys(data.predictions[0]);
    const rows = data.predictions.map((r: any) => headers.map((h) => r[h]).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'churnguard_predictions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bulk Churn Prediction</h1>
        <p className="text-sm text-slate-400">Upload a compatible CSV to score multiple customers without overwriting training data.</p>
      </div>

      <div className="card flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <input
          type="file"
          accept=".csv"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="text-sm text-slate-300"
        />
        <button className="btn-primary" disabled={!file || loading} onClick={handleUpload}>
          {loading ? 'Scoring...' : 'Run Batch Prediction'}
        </button>
        {data && (
          <button className="px-4 py-2 rounded-lg border border-slate-700 text-sm hover:bg-slate-800" onClick={downloadCsv}>
            Download CSV
          </button>
        )}
      </div>

      {error && <div className="card border-rose-500/40 text-rose-400 text-sm">{error}</div>}

      {data && (
        <div className="card space-y-4">
          <div className="flex gap-6 text-sm">
            <span>Total Scored: <strong className="text-sky-400">{data.total_rows}</strong></span>
            <span>High Risk: <strong className="text-rose-400">{data.high_risk_count}</strong></span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Customer ID</th>
                  <th className="py-2 pr-4">Tenure</th>
                  <th className="py-2 pr-4">Contract</th>
                  <th className="py-2 pr-4">Monthly</th>
                  <th className="py-2 pr-4">Churn %</th>
                  <th className="py-2">Risk</th>
                </tr>
              </thead>
              <tbody>
                {data.predictions.slice(0, 100).map((r: any, i: number) => (
                  <tr key={i} className="border-b border-slate-800/60">
                    <td className="py-2 pr-4 font-mono text-xs">{r.customerID}</td>
                    <td className="py-2 pr-4">{r.tenure}m</td>
                    <td className="py-2 pr-4">{r.Contract}</td>
                    <td className="py-2 pr-4">${r.MonthlyCharges}</td>
                    <td className="py-2 pr-4 text-sky-400">{r.churn_probability_pct}%</td>
                    <td className="py-2">{r.risk_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
