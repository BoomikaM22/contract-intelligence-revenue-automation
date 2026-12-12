import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck2,
  History,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STATUS_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#64748b'];
const AGING_STYLES = [
  { bar: 'bg-emerald-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { bar: 'bg-amber-500', pill: 'bg-amber-50 text-amber-700 border-amber-200' },
  { bar: 'bg-orange-500', pill: 'bg-orange-50 text-orange-700 border-orange-200' },
  { bar: 'bg-rose-500', pill: 'bg-rose-50 text-rose-700 border-rose-200' },
];

function KpiCard({ title, value, subtitle, badge, icon: Icon, tone = 'indigo', to }) {
  const tones = {
    indigo: { ring: 'bg-indigo-50 text-indigo-600 ring-indigo-100', badge: 'bg-indigo-50 text-indigo-700' },
    emerald: { ring: 'bg-emerald-50 text-emerald-600 ring-emerald-100', badge: 'bg-emerald-50 text-emerald-700' },
    amber: { ring: 'bg-amber-50 text-amber-600 ring-amber-100', badge: 'bg-amber-50 text-amber-700' },
    rose: { ring: 'bg-rose-50 text-rose-600 ring-rose-100', badge: 'bg-rose-50 text-rose-700' },
  };
  const t = tones[tone];

  return (
    <Link
      to={to || '#'}
      className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`p-2.5 rounded-xl ring-4 ${t.ring}`}>
          <Icon className="w-5 h-5" />
        </div>
        {badge && (
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${t.badge}`}>
            {badge}
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold text-slate-900 tracking-tight tabular-nums">{value}</p>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="truncate">{subtitle}</span>
        <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
      </div>
    </Link>
  );
}

function CustomRevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 text-white px-3.5 py-2.5 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
      <div className="font-semibold text-slate-300">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            {entry.name}
          </span>
          <span className="font-bold tabular-nums">${Number(entry.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [chartMode, setChartMode] = useState('area');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/analytics/dashboard');
      setStats(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load dashboard statistics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await api.post('/demo/seed-my-org');
      addToast('Synthetic portfolio seeded into MongoDB.', 'success');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load synthetic dataset');
      addToast('Failed to load synthetic dataset.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-40 bg-slate-200/80 rounded-3xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800">
        <p className="font-semibold">Unable to load dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-3 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  const isEmpty = stats && stats.total_contracts === 0 && stats.total_invoices === 0;
  const maxAgingAmount = Math.max(
    1,
    ...(stats.aging_buckets || []).map((b) => Number(b.amount || 0))
  );

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      {/* Executive Hero Portfolio Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white p-6 sm:p-7 shadow-lg border border-slate-800">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-24 w-64 h-64 rounded-full bg-violet-500/15 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{user?.organization_name || 'Enterprise Workspace'} • Live MongoDB + SQL Ledger</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Executive Revenue &amp; Contract Intelligence
            </h1>
            <div className="flex flex-wrap items-center gap-6 pt-1 text-sm">
              <div>
                <div className="text-xs text-slate-400">Collected Revenue</div>
                <div className="text-lg font-bold text-emerald-400 tabular-nums">
                  ${Number(stats.collected_revenue).toLocaleString()}
                </div>
              </div>
              <div className="h-8 w-px bg-white/15 hidden sm:block" />
              <div>
                <div className="text-xs text-slate-400">Collection Rate</div>
                <div className="flex items-center gap-2.5 mt-0.5">
                  <span className="text-lg font-bold text-white tabular-nums">{stats.payment_collection_rate}%</span>
                  <div className="w-28 h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                      style={{ width: `${Math.min(100, Math.max(0, stats.payment_collection_rate))}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isEmpty && (
              <button
                onClick={handleSeedDemo}
                disabled={seeding}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold shadow-sm transition"
              >
                {seeding ? 'Seeding Portfolio...' : 'Load Synthetic Dataset'}
              </button>
            )}
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-semibold shadow-sm transition"
            >
              <UploadCloud className="w-4 h-4" />
              Upload Document
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-medium transition"
            >
              <Bot className="w-4 h-4 text-indigo-300" />
              Ask AI (RAG)
            </Link>
            <button
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-sm font-medium transition"
              title="Refresh live metrics"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Commercial Contracts"
          value={stats.total_contracts}
          badge={`${stats.active_contracts} Active`}
          subtitle={`${stats.expiring_contracts} expiring soon`}
          icon={FileCheck2}
          tone="indigo"
          to="/contracts"
        />
        <KpiCard
          title="Total Revenue Billed"
          value={`$${Number(stats.total_revenue).toLocaleString()}`}
          badge={`${stats.total_invoices} Invoices`}
          subtitle={`$${Number(stats.collected_revenue).toLocaleString()} collected`}
          icon={DollarSign}
          tone="emerald"
          to="/analytics"
        />
        <KpiCard
          title="Outstanding Receivables"
          value={`$${Number(stats.outstanding_revenue).toLocaleString()}`}
          badge={`${stats.overdue_invoices} Overdue`}
          subtitle="Requires payment monitoring"
          icon={Clock}
          tone="amber"
          to="/payments"
        />
        <KpiCard
          title="Pending Human Approvals"
          value={stats.pending_approvals}
          badge="Human Gate"
          subtitle="PO mismatches, duplicates & review"
          icon={AlertTriangle}
          tone="rose"
          to="/invoices"
        />
      </div>

      {/* Primary Charts Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 8-col Cashflow Chart */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Revenue Flow</h2>
              <p className="text-xs text-slate-500">Billed vs collected revenue across invoice issue cycles</p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium">
              <button
                onClick={() => setChartMode('area')}
                className={`px-3 py-1 rounded-lg transition ${
                  chartMode === 'area' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Area
              </button>
              <button
                onClick={() => setChartMode('bar')}
                className={`px-3 py-1 rounded-lg transition ${
                  chartMode === 'bar' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Bar
              </button>
            </div>
          </div>

          {stats.monthly_revenue?.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'area' ? (
                  <AreaChart data={stats.monthly_revenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="billedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="collectedGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`)}
                    />
                    <Tooltip content={<CustomRevenueTooltip />} />
                    <Area type="monotone" dataKey="billed" name="Billed" stroke="#4f46e5" strokeWidth={2.5} fill="url(#billedGrad)" />
                    <Area type="monotone" dataKey="collected" name="Collected" stroke="#10b981" strokeWidth={2.5} fill="url(#collectedGrad)" />
                  </AreaChart>
                ) : (
                  <BarChart data={stats.monthly_revenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => (v >= 1000000 ? `$${(v / 1000000).toFixed(1)}M` : `$${Math.round(v / 1000)}k`)}
                    />
                    <Tooltip content={<CustomRevenueTooltip />} />
                    <Bar dataKey="billed" name="Billed" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No monthly invoice data yet. Upload documents or create invoices to view trends.
            </div>
          )}
        </div>

        {/* 4-col Donut Breakdown */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm flex flex-col">
          <div className="mb-2">
            <h2 className="text-base font-bold text-slate-900">Invoice Status Mix</h2>
            <p className="text-xs text-slate-500">Live distribution across workflow stages</p>
          </div>

          {stats.invoice_status_distribution?.length > 0 ? (
            <>
              <div className="relative h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.invoice_status_distribution}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {stats.invoice_status_distribution.map((_, idx) => (
                        <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums">{stats.total_invoices}</span>
                  <span className="text-[11px] font-medium text-slate-500">Invoices</span>
                </div>
              </div>

              <div className="mt-2 space-y-1.5 overflow-y-auto max-h-36 pr-1">
                {stats.invoice_status_distribution.map((item, idx) => (
                  <div key={item.status} className="flex items-center justify-between text-xs py-1">
                    <span className="flex items-center gap-2 text-slate-700 font-medium">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_COLORS[idx % STATUS_COLORS.length] }}
                      />
                      {item.status}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">{item.count}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">No invoice records yet.</div>
          )}
        </div>
      </div>

      {/* Operational Intelligence Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AR Aging Exposure */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">AR Aging Buckets</h2>
              <p className="text-xs text-slate-500">Open balance exposure by days past due</p>
            </div>
            <Receipt className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3.5">
            {(stats.aging_buckets || []).map((b, idx) => {
              const st = AGING_STYLES[idx % AGING_STYLES.length];
              const pct = Math.round((Number(b.amount || 0) / maxAgingAmount) * 100);
              return (
                <div key={b.bucket} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{b.bucket}</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${st.pill}`}>
                        {b.count} inv
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        ${Number(b.amount || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Expiring Contracts Radar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-amber-600" /> Renewal Radar
              </h2>
              <p className="text-xs text-slate-500">Upcoming contract expirations</p>
            </div>
            <Link to="/contracts" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all
            </Link>
          </div>

          {stats.expiring_contracts_list?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.expiring_contracts_list.map((c) => (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 hover:bg-amber-50/70 border border-slate-200/80 hover:border-amber-200 transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{c.contract_number}</div>
                    <div className="text-xs text-slate-500 truncate">{c.vendor_name}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                      {c.expiry_date}
                    </span>
                    {c.contract_value != null && (
                      <div className="text-[11px] font-semibold text-slate-700 mt-0.5 tabular-nums">
                        ${Number(c.contract_value).toLocaleString()}
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-10 text-center">No contracts expiring soon.</div>
          )}
        </div>

        {/* Governance & Audit Timeline */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" /> Governance Feed
              </h2>
              <p className="text-xs text-slate-500">Latest audited system &amp; user actions</p>
            </div>
            <Link to="/notifications" className="text-xs font-semibold text-indigo-600 hover:underline">
              Audit Log
            </Link>
          </div>

          {stats.recent_activity?.length > 0 ? (
            <div className="relative pl-4 border-l border-slate-200 space-y-3.5">
              {stats.recent_activity.map((ev) => (
                <div key={ev.id} className="relative text-xs">
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                  <div className="font-semibold text-slate-900">{ev.action}</div>
                  <div className="text-slate-500 flex items-center justify-between gap-2 mt-0.5">
                    <span className="truncate">{ev.entity_type}: {ev.entity_id}</span>
                    <span className="shrink-0 text-[11px]">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-10 text-center">No recent audit events.</div>
          )}
        </div>
      </div>

      {/* Bottom AI Workflow Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-900">Multi-Agent Revenue Pipeline Ready</h3>
            <p className="text-xs text-slate-500">
              Launch contract extraction, 3-way PO validation, overdue monitoring, or BI reporting with one click.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/invoices" className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50">
            Review Flagged Invoices
          </Link>
          <Link to="/agents" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">
            Open Agent Orchestrator →
          </Link>
        </div>
      </div>
    </div>
  );
}
