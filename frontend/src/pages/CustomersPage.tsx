import React, { useEffect, useState } from 'react';
import { getCustomers, getDatasetCustomers } from '../services/api';

export default function CustomersPage() {
  const [tab, setTab] = useState<'dataset' | 'scored'>('dataset');
  const [customers, setCustomers] = useState<any[]>([]);
  const [datasetData, setDatasetData] = useState<any>({ total: 0, page: 1, total_pages: 1, records: [] });
  const [search, setSearch] = useState('');
  const [churnFilter, setChurnFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (tab === 'scored') {
      getCustomers(search || undefined).then(setCustomers).catch(() => {});
    } else {
      getDatasetCustomers({
        search: search || undefined,
        churn: churnFilter || undefined,
        page,
        page_size: 25,
      })
        .then(setDatasetData)
        .catch(() => {});
    }
  }, [tab, search, churnFilter, page]);

  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0f1c3f]">Customer Management</h1>
          <p className="text-sm text-slate-500">
            Browse all {datasetData.total ? datasetData.total.toLocaleString() : 'Telco'} dataset records or view scored prediction history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="input-field w-56"
            placeholder="Search customer ID..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
          />
          {tab === 'dataset' && (
            <select
              className="input-field w-36"
              value={churnFilter}
              onChange={(e) => {
                setChurnFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Status</option>
              <option value="Yes">Churned</option>
              <option value="No">Active</option>
            </select>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => { setTab('dataset'); setPage(1); }}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
            tab === 'dataset'
              ? 'bg-[#2f6fed] text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Dataset Records ({datasetData.total.toLocaleString()})
        </button>
        <button
          onClick={() => setTab('scored')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
            tab === 'scored'
              ? 'bg-[#2f6fed] text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          Scored Customers ({customers.length})
        </button>
      </div>

      {tab === 'dataset' ? (
        <div className="card space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pr-4">Customer ID</th>
                  <th className="py-2.5 pr-4">Tenure</th>
                  <th className="py-2.5 pr-4">Contract</th>
                  <th className="py-2.5 pr-4">Internet</th>
                  <th className="py-2.5 pr-4">Payment</th>
                  <th className="py-2.5 pr-4">Monthly</th>
                  <th className="py-2.5 pr-4">Total</th>
                  <th className="py-2.5">Churn</th>
                </tr>
              </thead>
              <tbody>
                {datasetData.records.map((c: any) => (
                  <tr key={c.customer_id} className="border-b border-slate-100 hover:bg-slate-50/80">
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{c.customer_id}</td>
                    <td className="py-2.5 pr-4">{c.tenure}m</td>
                    <td className="py-2.5 pr-4">{c.contract}</td>
                    <td className="py-2.5 pr-4">{c.internet_service}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{c.payment_method}</td>
                    <td className="py-2.5 pr-4">${c.monthly_charges}</td>
                    <td className="py-2.5 pr-4">${c.total_charges}</td>
                    <td className="py-2.5">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          c.churn === 'Yes'
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {c.churn}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-2 text-sm text-slate-500">
            <span>
              Page <strong className="text-slate-800">{datasetData.page}</strong> of{' '}
              <strong className="text-slate-800">{datasetData.total_pages}</strong>
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= datasetData.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          {customers.length === 0 ? (
            <p className="text-sm text-slate-500">No customers scored yet. Run a prediction on the Churn Prediction page.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 pr-4">Customer ID</th>
                  <th className="py-2.5 pr-4">Tenure</th>
                  <th className="py-2.5 pr-4">Contract</th>
                  <th className="py-2.5 pr-4">Monthly</th>
                  <th className="py-2.5 pr-4">Predictions</th>
                  <th className="py-2.5">Latest Risk</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.customer_id} className="border-b border-slate-100 hover:bg-slate-50/80">
                    <td className="py-2.5 pr-4 font-mono text-xs">{c.customer_id}</td>
                    <td className="py-2.5 pr-4">{c.tenure}m</td>
                    <td className="py-2.5 pr-4">{c.contract}</td>
                    <td className="py-2.5 pr-4">${c.monthly_charges}</td>
                    <td className="py-2.5 pr-4">{c.prediction_count}</td>
                    <td className="py-2.5">{c.latest_risk}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
