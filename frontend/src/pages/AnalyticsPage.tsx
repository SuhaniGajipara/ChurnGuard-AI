import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Clock, Lightbulb, RotateCcw, TrendingDown, UserMinus, Users } from 'lucide-react';
import {
  AnalyticsFilters,
  getBusinessInsights,
  getChurnByContract,
  getChurnByInternet,
  getChurnByMonthlyCharges,
  getChurnByOnlineSecurity,
  getChurnByPaperlessBilling,
  getChurnByPayment,
  getChurnByServiceCount,
  getChurnByTechSupport,
  getChurnByTenure,
  getAnalyticsOverview,
} from '../services/api';

interface GroupStat {
  category: string;
  total_customers: number;
  churned_customers: number;
  retained_customers: number;
  churn_rate: number;
  low_sample?: boolean;
}

const DEFAULT_FILTERS: AnalyticsFilters = {
  contract: 'All',
  internet_service: 'All',
  tenure_group: 'All',
};

const TOOLTIP_STYLE = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 4px 12px rgba(15,28,63,0.08)',
};

function RateTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const row: GroupStat = payload[0].payload;
  return (
    <div style={TOOLTIP_STYLE} className="p-3 space-y-1 text-slate-700">
      <p className="font-semibold text-[#0f1c3f]">{label}</p>
      <p>Churn Rate: <strong className="text-blue-600">{row.churn_rate.toFixed(1)}%</strong></p>
      <p>Total Customers: <strong>{row.total_customers.toLocaleString()}</strong></p>
      <p>Churned: <strong className="text-rose-500">{row.churned_customers.toLocaleString()}</strong></p>
      <p>Retained: <strong className="text-emerald-600">{row.retained_customers.toLocaleString()}</strong></p>
      {row.low_sample && <p className="text-amber-600 font-medium">Low sample (&lt;30 customers)</p>}
    </div>
  );
}

function EmptyState({ message = 'No data matches the selected filters.' }: { message?: string }) {
  return <div className="h-full flex items-center justify-center text-sm text-slate-400">{message}</div>;
}

export default function AnalyticsPage() {
  const [filters, setFilters] = useState<AnalyticsFilters>(DEFAULT_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [byTenure, setByTenure] = useState<GroupStat[]>([]);
  const [byContract, setByContract] = useState<GroupStat[]>([]);
  const [byPayment, setByPayment] = useState<GroupStat[]>([]);
  const [byInternet, setByInternet] = useState<GroupStat[]>([]);
  const [byTechSupport, setByTechSupport] = useState<GroupStat[]>([]);
  const [byOnlineSecurity, setByOnlineSecurity] = useState<GroupStat[]>([]);
  const [byCharges, setByCharges] = useState<GroupStat[]>([]);
  const [byPaperless, setByPaperless] = useState<GroupStat[]>([]);
  const [byServiceCount, setByServiceCount] = useState<{ columns_included: string[]; data: GroupStat[] }>({
    columns_included: [],
    data: [],
  });
  const [insights, setInsights] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const params: AnalyticsFilters = {};
    if (filters.contract && filters.contract !== 'All') params.contract = filters.contract;
    if (filters.internet_service && filters.internet_service !== 'All')
      params.internet_service = filters.internet_service;
    if (filters.tenure_group && filters.tenure_group !== 'All') params.tenure_group = filters.tenure_group;

    Promise.all([
      getAnalyticsOverview(params),
      getChurnByTenure(params),
      getChurnByContract(params),
      getChurnByPayment(params),
      getChurnByInternet(params),
      getChurnByTechSupport(params),
      getChurnByOnlineSecurity(params),
      getChurnByMonthlyCharges(params),
      getChurnByPaperlessBilling(params),
      getChurnByServiceCount(params),
      getBusinessInsights(params),
    ])
      .then(([ov, ten, con, pay, net, sup, sec, chg, pap, svc, ins]) => {
        if (!active) return;
        setOverview(ov);
        setByTenure(ten);
        setByContract(con);
        setByPayment(pay);
        setByInternet(net);
        setByTechSupport(sup);
        setByOnlineSecurity(sec);
        setByCharges(chg);
        setByPaperless(pap);
        setByServiceCount(svc);
        setInsights(ins);
      })
      .catch(() => {
        if (active) setError('Unable to load analytics data from the backend API.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const maxContractRate = byContract.length ? Math.max(...byContract.map((c) => c.churn_rate)) : 0;

  return (
    <div className="space-y-8">
      {/* Section 1: Header & Global Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#0f1c3f]">Customer Analytics</h1>
            <p className="text-sm text-slate-500">
              Explore customer behavior, service usage and churn patterns. Historical churn rates are descriptive statistics, not predictions.
            </p>
          </div>
          <button
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        <div className="card grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Contract Type</label>
            <select
              className="input-field mt-1"
              value={filters.contract}
              onChange={(e) => setFilters((f) => ({ ...f, contract: e.target.value }))}
            >
              <option value="All">All Contracts</option>
              <option value="Month-to-month">Month-to-month</option>
              <option value="One year">One year</option>
              <option value="Two year">Two year</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Internet Service</label>
            <select
              className="input-field mt-1"
              value={filters.internet_service}
              onChange={(e) => setFilters((f) => ({ ...f, internet_service: e.target.value }))}
            >
              <option value="All">All Internet Services</option>
              <option value="Fiber optic">Fiber optic</option>
              <option value="DSL">DSL</option>
              <option value="No">No internet service</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">Tenure Group</label>
            <select
              className="input-field mt-1"
              value={filters.tenure_group}
              onChange={(e) => setFilters((f) => ({ ...f, tenure_group: e.target.value }))}
            >
              <option value="All">All Tenure Groups</option>
              <option value="0-12m">0–12 months</option>
              <option value="13-24m">13–24 months</option>
              <option value="25-36m">25–36 months</option>
              <option value="37-48m">37–48 months</option>
              <option value="49-60m">49–60 months</option>
              <option value="61-72m">61–72 months</option>
            </select>
          </div>
        </div>
      </div>

      {error && <div className="card border-rose-200 bg-rose-50 text-rose-700 text-sm">{error}</div>}

      {/* Section 2: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Customers',
            value: loading || !overview ? '—' : overview.total_customers.toLocaleString(),
            icon: Users,
            bg: 'bg-blue-50 text-blue-600',
          },
          {
            label: 'Churned Customers',
            value: loading || !overview ? '—' : overview.churned_customers.toLocaleString(),
            icon: UserMinus,
            bg: 'bg-rose-50 text-rose-500',
          },
          {
            label: 'Overall Churn Rate',
            value: loading || !overview ? '—' : `${overview.churn_rate.toFixed(1)}%`,
            icon: TrendingDown,
            bg: 'bg-purple-50 text-purple-600',
          },
          {
            label: 'Average Customer Tenure',
            value: loading || !overview ? '—' : `${overview.avg_tenure} mo`,
            icon: Clock,
            bg: 'bg-teal-50 text-teal-600',
          },
        ].map(({ label, value, icon: Icon, bg }) => (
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

      {/* Section 3: Customer Lifecycle Analysis */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0f1c3f]">Customer Lifecycle Analysis</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Tenure Bucket</h3>
            <p className="text-xs text-slate-500 mb-3">Percentage of customers who churned in each tenure range</p>
            {byTenure.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byTenure} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#2563eb" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Contract Type</h3>
            <p className="text-xs text-slate-500 mb-3">Highest historical rate highlighted (correlation, not causation)</p>
            {byContract.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byContract} layout="vertical" margin={{ top: 5, right: 44, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="category" stroke="#64748b" fontSize={12} width={115} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" radius={[0, 8, 8, 0]}>
                    {byContract.map((entry) => (
                      <Cell key={entry.category} fill={entry.churn_rate === maxContractRate ? '#2563eb' : '#93c5fd'} />
                    ))}
                    <LabelList dataKey="churn_rate" position="right" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80 lg:col-span-2">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Customer Distribution by Tenure</h3>
            <p className="text-xs text-slate-500 mb-3">Retained vs churned customer counts per tenure group</p>
            {byTenure.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byTenure}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="retained_customers" name="Retained" stackId="a" fill="#0d9488" />
                  <Bar dataKey="churned_customers" name="Churned" stackId="a" fill="#f43f5e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>
        </div>
      </section>

      {/* Section 4: Payment & Service Analysis */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0f1c3f]">Payment &amp; Service Analysis</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Payment Method</h3>
            <p className="text-xs text-slate-500 mb-3">Sorted highest churn rate first</p>
            {byPayment.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byPayment} layout="vertical" margin={{ top: 5, right: 44, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <YAxis type="category" dataKey="category" stroke="#64748b" fontSize={11} width={150} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#0284c7" radius={[0, 8, 8, 0]}>
                    <LabelList dataKey="churn_rate" position="right" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Internet Service</h3>
            <p className="text-xs text-slate-500 mb-3">Fiber optic, DSL, and no internet service</p>
            {byInternet.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byInternet} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#6366f1" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Tech Support</h3>
            <p className="text-xs text-slate-500 mb-3">Comparison across Tech Support subscription status</p>
            {byTechSupport.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byTechSupport} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#0d9488" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Online Security</h3>
            <p className="text-xs text-slate-500 mb-3">Comparison across Online Security subscription status</p>
            {byOnlineSecurity.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byOnlineSecurity} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#3b82f6" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>
        </div>
      </section>

      {/* Section 5: Pricing & Customer Behavior */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#0f1c3f]">Pricing &amp; Customer Behavior</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Monthly Charges</h3>
            <p className="text-xs text-slate-500 mb-3">Mutually exclusive charge brackets</p>
            {byCharges.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byCharges} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#2563eb" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Paperless Billing</h3>
            <p className="text-xs text-slate-500 mb-3">Yes vs No billing preference</p>
            {byPaperless.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byPaperless} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#0d9488" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>

          <div className="card h-80 lg:col-span-2">
            <h3 className="font-semibold text-[#0f1c3f] mb-1">Churn Rate by Subscribed Service Count</h3>
            <p className="text-xs text-slate-500 mb-3">
              Columns counted: {byServiceCount.columns_included.join(', ') || 'PhoneService, OnlineSecurity, DeviceProtection, TechSupport, StreamingTV, StreamingMovies'}
            </p>
            {byServiceCount.data.length ? (
              <ResponsiveContainer width="100%" height="78%">
                <BarChart data={byServiceCount.data} margin={{ top: 18, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="category" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${v}%`} />
                  <Tooltip content={<RateTooltip />} />
                  <Bar dataKey="churn_rate" fill="#4f46e5" radius={[8, 8, 0, 0]}>
                    <LabelList dataKey="churn_rate" position="top" formatter={(v: number) => `${v.toFixed(1)}%`} fontSize={11} fill="#334155" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyState />}
          </div>
        </div>
      </section>

      {/* Section 6: Dynamic Business Insights */}
      <section className="card space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0f1c3f]">Business Insights</h2>
            <p className="text-xs text-slate-500">Generated dynamically from the filtered dataset. Correlation does not imply causation.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {insights.map((ins, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-[#f4f6fb] border border-slate-200/80 text-sm">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-blue-700 uppercase tracking-wide">{ins.category}</span>
                {ins.low_sample && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    <AlertTriangle className="w-3 h-3" /> Low sample
                  </span>
                )}
              </div>
              <p className="text-slate-700 leading-relaxed">{ins.message}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
