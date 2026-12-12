import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck2,
  History,
  Receipt,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#64748b'];
const AGING_COLORS = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo', to }) {
  const accentMap = {
    indigo: { icon: 'bg-indigo-50 text-indigo-600', bar: 'from-indigo-500 to-violet-500' },
    emerald: { icon: 'bg-emerald-50 text-emerald-600', bar: 'from-emerald-500 to-teal-500' },
    amber: { icon: 'bg-amber-50 text-amber-600', bar: 'from-amber-500 to-orange-500' },
    rose: { icon: 'bg-rose-50 text-rose-600', bar: 'from-rose-500 to-pink-500' },
  };
  const st = accentMap[accent];
  return (
    <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${st.bar}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-xl ${st.icon}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {to && (
        <Link to={to} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline">
          Explore <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);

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
      <div className="space-y-4">
        <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Executive Revenue Dashboard</h1>
          <p className="text-sm text-slate-500">Live telemetry from MongoDB &amp; relational financial ledger</p>
        </div>
        <div className="flex items-center gap-2.5">
          {isEmpty && (
            <button
              onClick={handleSeedDemo}
              disabled={seeding}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
            >
              {seeding ? 'Seeding Synthetic Portfolio...' : 'Load Synthetic Dataset (Demo)'}
            </button>
          )}
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 shadow-xs"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Contracts"
          value={stats.total_contracts}
          subtitle={`${stats.active_contracts} Active • ${stats.expiring_contracts} Expiring Soon`}
          icon={FileCheck2}
          accent="indigo"
          to="/contracts"
        />
        <StatCard
          title="Total Revenue Billed"
          value={`$${Number(stats.total_revenue).toLocaleString()}`}
          subtitle={`Across ${stats.total_invoices} invoices (${stats.payment_collection_rate}% collected)`}
          icon={DollarSign}
          accent="emerald"
          to="/analytics"
        />
        <StatCard
          title="Outstanding Revenue"
          value={`$${Number(stats.outstanding_revenue).toLocaleString()}`}
          subtitle={`${stats.overdue_invoices} Overdue Invoices`}
          icon={Clock}
          accent="amber"
          to="/payments"
        />
        <StatCard
          title="Pending Human Approvals"
          value={stats.pending_approvals}
          subtitle="Discrepancies, duplicates & approvals"
          icon={AlertTriangle}
          accent="rose"
          to="/invoices"
        />
      </div>

      {/* Secondary KPI strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-slate-500 font-medium">Collected Revenue</span>
            <p className="text-lg font-bold text-emerald-700">${Number(stats.collected_revenue).toLocaleString()}</p>
          </div>
          <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-slate-500 font-medium">Collection Rate</span>
            <p className="text-lg font-bold text-indigo-700">{stats.payment_collection_rate}%</p>
          </div>
          <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-slate-500 font-medium">Total Invoices</span>
            <p className="text-lg font-bold text-slate-900">{stats.total_invoices}</p>
          </div>
          <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Primary Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Monthly Revenue (Billed vs Collected)</h2>
          {stats.monthly_revenue?.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.monthly_revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                  <Legend />
                  <Bar dataKey="billed" name="Billed" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No monthly invoice data yet. Upload documents or create invoices to view trends.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Invoice Status Distribution</h2>
          {stats.invoice_status_distribution?.length > 0 ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.invoice_status_distribution}
                    dataKey="count"
                    nameKey="status"
                    cx="50%"
                    cy="46%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                    label
                  >
                    {stats.invoice_status_distribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No invoice records yet.
            </div>
          )}
        </div>
      </div>

      {/* Aging Buckets + Expiring Contracts + Recent Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-1">AR Aging Buckets</h2>
          <p className="text-xs text-slate-500 mb-4">Outstanding balances grouped by days past due</p>
          {stats.aging_buckets?.length > 0 ? (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.aging_buckets}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                  <Bar dataKey="amount" name="Outstanding ($)" radius={[6, 6, 0, 0]}>
                    {stats.aging_buckets.map((_, idx) => (
                      <Cell key={idx} fill={AGING_COLORS[idx % AGING_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-48 flex items-center justify-center text-xs text-slate-500">No open receivables.</div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-600" /> Expiring Contracts
            </h2>
            <Link to="/contracts" className="text-xs font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          {stats.expiring_contracts_list?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.expiring_contracts_list.map((c) => (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="block p-3 rounded-xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200/70 transition"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>{c.contract_number}</span>
                    <span className="text-amber-700">Expires {c.expiry_date}</span>
                  </div>
                  <div className="text-xs text-slate-600 truncate mt-0.5">{c.vendor_name}</div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-8 text-center">No contracts expiring soon.</div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-600" /> Recent Activity
            </h2>
            <Link to="/notifications" className="text-xs font-medium text-indigo-600 hover:underline">
              Audit Log
            </Link>
          </div>
          {stats.recent_activity?.length > 0 ? (
            <div className="space-y-2.5">
              {stats.recent_activity.map((ev) => (
                <div key={ev.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs">
                  <div className="font-semibold text-slate-800">{ev.action}</div>
                  <div className="text-slate-500 flex items-center justify-between mt-0.5">
                    <span>{ev.entity_type}: {ev.entity_id}</span>
                    <span>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-8 text-center">No recent audit events.</div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-5 text-white flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div>
          <h3 className="font-semibold text-base">Automate Your Next Contract or Invoice Review</h3>
          <p className="text-xs text-indigo-100 mt-0.5">
            Upload PDFs/DOCX for OCR + CUAD extraction, query with RAG citations, or run the 4-agent workflow.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/upload" className="px-4 py-2 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50">
            Upload Document
          </Link>
          <Link to="/invoices" className="px-4 py-2 rounded-xl bg-indigo-500/40 border border-white/30 text-white text-sm font-medium hover:bg-indigo-500/60">
            Review Invoices
          </Link>
          <Link to="/assistant" className="px-4 py-2 rounded-xl bg-indigo-500/40 border border-white/30 text-white text-sm font-medium hover:bg-indigo-500/60">
            Ask AI Assistant
          </Link>
        </div>
      </div>
    </div>
  );
}
