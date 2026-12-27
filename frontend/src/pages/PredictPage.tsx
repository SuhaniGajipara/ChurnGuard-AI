import React, { useState } from 'react';
import { CustomerInput, predictCustomer } from '../services/api';

const initialForm: CustomerInput = {
  customerID: '',
  tenure: 24,
  PhoneService: 'Yes',
  InternetService: 'Fiber optic',
  OnlineSecurity: 'No',
  DeviceProtection: 'No',
  TechSupport: 'No',
  StreamingTV: 'Yes',
  StreamingMovies: 'Yes',
  Contract: 'Month-to-month',
  PaperlessBilling: 'Yes',
  PaymentMethod: 'Electronic check',
  MonthlyCharges: 70.5,
  TotalCharges: 1692.0,
};

export default function PredictPage() {
  const [form, setForm] = useState<CustomerInput>(initialForm);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const data = await predictCustomer({
        ...form,
        customerID: form.customerID?.trim() || undefined,
      });
      setResult(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Prediction failed. Ensure the model is trained and backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const setField = (k: keyof CustomerInput, v: any) => setForm((prev) => ({ ...prev, [k]: v }));

  const riskBadge = (risk: string) =>
    risk === 'High Risk'
      ? 'bg-rose-50 text-rose-600 border-rose-200'
      : risk === 'Medium Risk'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0f1c3f]">Predict Customer Churn</h1>
        <p className="text-sm text-slate-500">Enter customer details to predict churn probability and retention actions.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className="card xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <h2 className="text-base font-semibold text-[#0f1c3f]">Customer Information</h2>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Customer ID (optional)</label>
            <input className="input-field mt-1" value={form.customerID} onChange={(e) => setField('customerID', e.target.value)} placeholder="Auto-generated if blank" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Tenure (months)</label>
            <input type="number" min={0} max={120} className="input-field mt-1" value={form.tenure} onChange={(e) => setField('tenure', Number(e.target.value))} />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Monthly Charges ($)</label>
            <input type="number" step="0.01" min={0} className="input-field mt-1" value={form.MonthlyCharges} onChange={(e) => setField('MonthlyCharges', Number(e.target.value))} />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Total Charges ($)</label>
            <input type="number" step="0.01" min={0} className="input-field mt-1" value={form.TotalCharges} onChange={(e) => setField('TotalCharges', Number(e.target.value))} />
          </div>
          {[
            { key: 'Contract', label: 'Contract Type', opts: ['Month-to-month', 'One year', 'Two year'] },
            { key: 'InternetService', label: 'Internet Service', opts: ['Fiber optic', 'DSL', 'No'] },
            { key: 'PaymentMethod', label: 'Payment Method', opts: ['Electronic check', 'Mailed check', 'Bank transfer (automatic)', 'Credit card (automatic)'] },
            { key: 'PhoneService', label: 'Phone Service', opts: ['Yes', 'No'] },
            { key: 'OnlineSecurity', label: 'Online Security', opts: ['Yes', 'No', 'No internet service'] },
            { key: 'DeviceProtection', label: 'Device Protection', opts: ['Yes', 'No', 'No internet service'] },
            { key: 'TechSupport', label: 'Tech Support', opts: ['Yes', 'No', 'No internet service'] },
            { key: 'StreamingTV', label: 'Streaming TV', opts: ['Yes', 'No', 'No internet service'] },
            { key: 'StreamingMovies', label: 'Streaming Movies', opts: ['Yes', 'No', 'No internet service'] },
            { key: 'PaperlessBilling', label: 'Paperless Billing', opts: ['Yes', 'No'] },
          ].map(({ key, label, opts }) => (
            <div key={key}>
              <label className="text-xs font-medium text-slate-600">{label}</label>
              <select
                className="input-field mt-1"
                value={String(form[key as keyof CustomerInput])}
                onChange={(e) => setField(key as keyof CustomerInput, e.target.value)}
              >
                {opts.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          ))}
          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Predicting...' : 'Predict Churn →'}
            </button>
          </div>
          {error && <p className="sm:col-span-2 text-sm text-rose-600">{error}</p>}
        </form>

        <div className="space-y-4">
          {result ? (
            <>
              <div className="card text-center space-y-3">
                <div className="mx-auto w-28 h-28 rounded-full border-[10px] border-blue-100 flex items-center justify-center relative">
                  <span className="text-3xl font-bold text-[#0f1c3f]">{Math.round(result.churn_probability_pct)}%</span>
                </div>
                <p className="text-sm font-semibold text-slate-600">Churn Probability</p>
                <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full border ${riskBadge(result.risk_level)}`}>
                  {result.risk_level}
                </span>
                <p className="text-xs text-slate-500">Prediction: <strong className="text-slate-800">{result.prediction}</strong> | {result.model_name}</p>
              </div>

              <div className="card space-y-2">
                <h3 className="font-semibold text-sm text-[#0f1c3f]">Top Contributing Factors</h3>
                {result.contributing_factors?.slice(0, 5).map((f: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-xs border-b border-slate-100 pb-1.5">
                    <span className="text-slate-600">{f.feature}</span>
                    <span className={f.contribution > 0 ? 'text-rose-500 font-semibold' : 'text-emerald-600 font-semibold'}>
                      {f.contribution > 0 ? '+' : ''}{f.contribution}
                    </span>
                  </div>
                ))}
              </div>

              <div className="card bg-amber-50/60 border-amber-200/70 space-y-2">
                <h3 className="font-semibold text-sm text-[#0f1c3f]">Recommended Actions</h3>
                {result.recommendations?.map((rec: any, idx: number) => (
                  <div key={idx} className="text-xs p-2.5 rounded-xl bg-white border border-slate-200/70">
                    <p className="font-medium text-slate-800">{rec.action}</p>
                    <p className="text-slate-500 mt-1">{rec.reason}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="card text-sm text-slate-500">
              Submit customer details to view real-time churn probability, contributing factors, and retention actions.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
