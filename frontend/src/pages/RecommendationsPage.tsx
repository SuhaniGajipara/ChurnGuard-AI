import React, { useEffect, useState } from 'react';
import { getRecommendations } from '../services/api';

export default function RecommendationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [priority, setPriority] = useState<string>('');

  useEffect(() => {
    getRecommendations(priority || undefined).then(setItems).catch(() => {});
  }, [priority]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Retention Recommendations</h1>
          <p className="text-sm text-slate-500">Rule-based retention actions generated from customer predictions and SHAP drivers.</p>
        </div>
        <select
          className="input-field !w-44"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500">No recommendations recorded yet. Run an individual churn prediction to generate actions.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 pr-4">Customer ID</th>
                <th className="py-2.5 pr-4">Priority</th>
                <th className="py-2.5 pr-4">Recommended Action</th>
                <th className="py-2.5">Reason</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-mono text-xs text-slate-700 whitespace-nowrap">{r.customer_id}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      r.priority === 'High' ? 'bg-rose-50 text-rose-600' :
                      r.priority === 'Medium' ? 'bg-amber-50 text-amber-700' :
                      'bg-emerald-50 text-emerald-700'
                    }`}>{r.priority}</span>
                  </td>
                  <td className="py-3 pr-4 font-medium text-[#0f1c3f]">{r.action}</td>
                  <td className="py-3 text-slate-600">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
