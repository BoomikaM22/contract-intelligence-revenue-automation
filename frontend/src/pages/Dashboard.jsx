import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck2,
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

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#64748b'];

function StatCard({ title, value, subtitle, icon: Icon, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-lg ${accentMap[accent]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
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
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load synthetic dataset');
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
            <div key={idx} className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-800">
        <p className="font-semibold">Unable to load dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-3 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-medium"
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
          <h1 className="text-2xl font-bold text-slate-900">Executive Revenue Dashboard</h1>
          <p className="text-sm text-slate-500">Live telemetry from MongoDB &amp; relational financial ledger</p>
        </div>
        <div className="flex items-center gap-2.5">
          {isEmpty && (
            <button
              onClick={handleSeedDemo}
              disabled={seeding}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
            >
              {seeding ? 'Seeding Synthetic Portfolio...' : 'Load Synthetic Dataset (Demo)'}
            </button>
          )}
          <button
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700"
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
        />
        <StatCard
          title="Total Revenue Billed"
          value={`$${Number(stats.total_revenue).toLocaleString()}`}
          subtitle={`Across ${stats.total_invoices} invoices (${stats.payment_collection_rate}% collected)`}
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="Outstanding Revenue"
          value={`$${Number(stats.outstanding_revenue).toLocaleString()}`}
          subtitle={`${stats.overdue_invoices} Overdue Invoices`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Pending Human Approvals"
          value={stats.pending_approvals}
          subtitle="Discrepancies, duplicates & approvals"
          icon={AlertTriangle}
          accent="rose"
        />
      </div>

      {/* Secondary KPI strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Collected Revenue</span>
            <p className="text-lg font-bold text-emerald-700">${Number(stats.collected_revenue).toLocaleString()}</p>
          </div>
          <TrendingUp className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Collection Rate</span>
            <p className="text-lg font-bold text-indigo-700">{stats.payment_collection_rate}%</p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-indigo-600" />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 font-medium">Total Invoices</span>
            <p className="text-lg font-bold text-slate-900">{stats.total_invoices}</p>
          </div>
          <Receipt className="w-5 h-5 text-slate-600" />
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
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
                  <Bar dataKey="billed" name="Billed" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Collected" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No monthly invoice data yet. Upload documents or create invoices to view trends.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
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
                    cy="48%"
                    outerRadius={80}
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

      {/* Quick Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-900">Quick Workflow Actions</h3>
          <p className="text-xs text-slate-500">Upload contracts/invoices, query via RAG, or review flagged discrepancies.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/upload" className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700">
            Upload Document
          </Link>
          <Link to="/invoices" className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50">
            Review Invoices
          </Link>
          <Link to="/assistant" className="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50">
            Ask AI Assistant
          </Link>
        </div>
      </div>
    </div>
  );
}
