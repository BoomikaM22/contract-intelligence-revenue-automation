import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CalendarClock,
  Clock,
  DollarSign,
  FileCheck2,
  Filter,
  History,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  UploadCloud,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Legend,
  Line,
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

// Curated Power BI + Tableau Corporate Palette
const BI_PALETTE = [
  '#118DFF', // Power BI Blue
  '#00B294', // Tableau Teal
  '#F2C80F', // Power BI Gold
  '#E66C37', // Tableau Coral/Orange
  '#744EC2', // Power BI Purple
  '#D64550', // Tableau Crimson
  '#197278', // Deep Slate Teal
  '#64748B', // Neutral Slate
];

const AGING_COLORS = ['#00B294', '#F2C80F', '#E66C37', '#D64550'];

const compactCurrency = (v) => {
  const num = Number(v || 0);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${Math.round(num / 1_000)}k`;
  return `$${num.toFixed(0)}`;
};

function BiKpiTile({ title, value, subtitle, badge, icon: Icon, color = '#118DFF', sparkData = [], sparkKey = 'billed', to }) {
  return (
    <Link
      to={to || '#'}
      className="group card-hover bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm hover:border-blue-300 flex flex-col justify-between relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 bottom-0 w-1" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between gap-2 pl-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tracking-tight tabular-nums">{value}</p>
        </div>
        <div
          className="p-2 rounded-lg shrink-0"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-2 pl-2 flex items-end justify-between gap-2">
        <div className="min-w-0">
          {badge && (
            <span
              className="inline-block px-2 py-0.5 rounded text-[10px] font-bold mb-1"
              style={{ backgroundColor: `${color}15`, color }}
            >
              {badge}
            </span>
          )}
          <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
            <span className="truncate">{subtitle}</span>
            <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-blue-600 shrink-0" />
          </div>
        </div>

        {sparkData.length > 1 && (
          <div className="w-20 h-9 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData}>
                <Area
                  type="monotone"
                  dataKey={sparkKey}
                  stroke={color}
                  strokeWidth={1.8}
                  fill={color}
                  fillOpacity={0.15}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </Link>
  );
}

function BiTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900/95 text-white px-3.5 py-2.5 rounded-lg shadow-xl border border-slate-700 text-xs space-y-1.5 backdrop-blur-sm">
      <div className="font-bold text-slate-200 border-b border-slate-700 pb-1">{label}</div>
      {payload.map((entry) => {
        const isPct = entry.dataKey === 'collection_rate';
        return (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="font-bold tabular-nums text-white">
              {isPct ? `${entry.value}%` : `$${Number(entry.value || 0).toLocaleString()}`}
            </span>
          </div>
        );
      })}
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

  // Power BI / Tableau interactive controls
  const [chartType, setChartType] = useState('combo'); // combo | bar | area
  const [pieMetric, setPieMetric] = useState('count'); // count | amount
  const [showLabels, setShowLabels] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);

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
      <div className="space-y-5">
        <div className="h-36 bg-slate-200/80 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-32 bg-white rounded-xl border border-slate-200 animate-pulse" />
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
  const statusList = stats.invoice_status_distribution || [];
  const monthlyList = stats.monthly_revenue || [];
  const filteredMonthly = selectedMonth
    ? monthlyList.filter((m) => m.month === selectedMonth)
    : monthlyList;

  const totalPieSum = statusList.reduce((acc, s) => acc + Number(s[pieMetric] || 0), 0) || 1;
  const activeStatusRow = selectedStatus
    ? statusList.find((s) => s.status === selectedStatus)
    : null;

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Executive Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-md border border-slate-800">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-sky-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{user?.organization_name || 'Enterprise Workspace'} • Power BI / Tableau Analytics View</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Executive Revenue &amp; Contract Intelligence
            </h1>
            <div className="flex flex-wrap items-center gap-5 pt-0.5 text-xs">
              <div>
                <span className="text-slate-400">Collected: </span>
                <span className="font-bold text-emerald-400 text-sm tabular-nums">
                  ${Number(stats.collected_revenue).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Collection Rate:</span>
                <span className="font-bold text-white text-sm tabular-nums">{stats.payment_collection_rate}%</span>
                <div className="w-24 h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300"
                    style={{ width: `${Math.min(100, Math.max(0, stats.payment_collection_rate))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isEmpty && (
              <button
                onClick={handleSeedDemo}
                disabled={seeding}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold"
              >
                {seeding ? 'Seeding...' : 'Load Synthetic Dataset'}
              </button>
            )}
            <Link
              to="/upload"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
            >
              <UploadCloud className="w-4 h-4" /> Upload Document
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-medium transition"
            >
              <Bot className="w-4 h-4 text-sky-300" /> Ask AI (RAG)
            </Link>
            <button
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs transition"
              title="Refresh BI telemetry"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Power BI / Tableau Interactive Slicer Ribbon */}
      <div className="bg-white rounded-xl border border-slate-200/90 px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 mr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600" /> Slicers:
          </span>
          <select
            value={selectedMonth || ''}
            onChange={(e) => setSelectedMonth(e.target.value || null)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-slate-50 font-medium text-slate-700"
          >
            <option value="">All Months ({monthlyList.length})</option>
            {monthlyList.map((m) => (
              <option key={m.month} value={m.month}>{m.month}</option>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1">
            {statusList.slice(0, 6).map((s, idx) => {
              const active = selectedStatus === s.status;
              return (
                <button
                  key={s.status}
                  onClick={() => setSelectedStatus(active ? null : s.status)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: BI_PALETTE[idx % BI_PALETTE.length] }}
                  />
                  {s.status}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
              showLabels
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <Tag className="w-3 h-3" /> Data Labels: {showLabels ? 'ON' : 'OFF'}
          </button>
          {(selectedStatus || selectedMonth) && (
            <button
              onClick={() => {
                setSelectedStatus(null);
                setSelectedMonth(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Active Cross-Filter Callout Banner */}
      {activeStatusRow && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950 animate-fade-in">
          <div>
            <strong>Cross-Filter Active ({activeStatusRow.status}):</strong>{' '}
            {activeStatusRow.count} invoices totaling{' '}
            <strong>${Number(activeStatusRow.amount || 0).toLocaleString()}</strong> (
            {((activeStatusRow.count / Math.max(1, stats.total_invoices)) * 100).toFixed(1)}% of total invoices)
          </div>
          <Link to="/invoices" className="font-bold text-blue-700 hover:underline">
            Drill down in Invoices →
          </Link>
        </div>
      )}

      {/* 4 Tableau-Style KPI Tiles with Embedded Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <BiKpiTile
          title="Commercial Contracts"
          value={stats.total_contracts}
          badge={`${stats.active_contracts} Active`}
          subtitle={`${stats.expiring_contracts} expiring soon`}
          icon={FileCheck2}
          color="#118DFF"
          sparkData={monthlyList}
          sparkKey="billed"
          to="/contracts"
        />
        <BiKpiTile
          title="Total Revenue Billed"
          value={`$${Number(stats.total_revenue).toLocaleString()}`}
          badge={`${stats.total_invoices} Invoices`}
          subtitle={`$${Number(stats.collected_revenue).toLocaleString()} collected`}
          icon={DollarSign}
          color="#00B294"
          sparkData={monthlyList}
          sparkKey="collected"
          to="/analytics"
        />
        <BiKpiTile
          title="Outstanding Receivables"
          value={`$${Number(stats.outstanding_revenue).toLocaleString()}`}
          badge={`${stats.overdue_invoices} Overdue`}
          subtitle="Open ledger balance"
          icon={Clock}
          color="#E66C37"
          sparkData={monthlyList}
          sparkKey="outstanding"
          to="/payments"
        />
        <BiKpiTile
          title="Pending Human Approvals"
          value={stats.pending_approvals}
          badge="Approval Gate"
          subtitle="Mismatches, duplicates & review"
          icon={AlertTriangle}
          color="#D64550"
          sparkData={monthlyList}
          sparkKey="collection_rate"
          to="/invoices"
        />
      </div>

      {/* Main BI Report Canvas: 7-col Combo Chart + 5-col Interactive Pie/Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Power BI Line + Clustered Column Combo Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Revenue Performance &amp; Collection Rate (%)
              </h2>
              <p className="text-[11px] text-slate-500">
                Power BI Combo Visual: Billed &amp; Collected ($) vs Collection % Trend
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              {[
                { id: 'combo', label: 'Combo' },
                { id: 'bar', label: 'Bar' },
                { id: 'area', label: 'Area' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setChartType(m.id)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    chartType === m.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {filteredMonthly.length > 0 ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'combo' ? (
                  <ComposedChart data={filteredMonthly} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis
                      yAxisId="left"
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={compactCurrency}
                    />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#d97706' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip content={<BiTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar yAxisId="left" dataKey="billed" name="Billed ($)" fill="#118DFF" radius={[4, 4, 0, 0]} barSize={22}>
                      {showLabels && (
                        <LabelList dataKey="billed" position="top" formatter={compactCurrency} style={{ fontSize: 10, fill: '#1e3a8a', fontWeight: 600 }} />
                      )}
                    </Bar>
                    <Bar yAxisId="left" dataKey="collected" name="Collected ($)" fill="#00B294" radius={[4, 4, 0, 0]} barSize={22}>
                      {showLabels && (
                        <LabelList dataKey="collected" position="top" formatter={compactCurrency} style={{ fontSize: 10, fill: '#065f46', fontWeight: 600 }} />
                      )}
                    </Bar>
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="collection_rate"
                      name="Collection Rate (%)"
                      stroke="#F2C80F"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#D97706', strokeWidth: 2, stroke: '#fff' }}
                    />
                  </ComposedChart>
                ) : chartType === 'bar' ? (
                  <BarChart data={filteredMonthly} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={compactCurrency} />
                    <Tooltip content={<BiTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="billed" name="Billed ($)" fill="#118DFF" radius={[4, 4, 0, 0]}>
                      {showLabels && <LabelList dataKey="billed" position="top" formatter={compactCurrency} style={{ fontSize: 10, fill: '#1e3a8a' }} />}
                    </Bar>
                    <Bar dataKey="collected" name="Collected ($)" fill="#00B294" radius={[4, 4, 0, 0]}>
                      {showLabels && <LabelList dataKey="collected" position="top" formatter={compactCurrency} style={{ fontSize: 10, fill: '#065f46' }} />}
                    </Bar>
                    <Bar dataKey="outstanding" name="Outstanding ($)" fill="#E66C37" radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <AreaChart data={filteredMonthly} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="biBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#118DFF" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#118DFF" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="biTeal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00B294" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#00B294" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={compactCurrency} />
                    <Tooltip content={<BiTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area type="monotone" dataKey="billed" name="Billed ($)" stroke="#118DFF" strokeWidth={2.5} fill="url(#biBlue)" />
                    <Area type="monotone" dataKey="collected" name="Collected ($)" stroke="#00B294" strokeWidth={2.5} fill="url(#biTeal)" />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500">
              No monthly invoice data yet.
            </div>
          )}
        </div>

        {/* Interactive Tableau-Style Pie / Donut Chart with Table Legend */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Invoice Status Distribution</h2>
              <p className="text-[11px] text-slate-500">Click any slice to cross-filter details</p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                onClick={() => setPieMetric('count')}
                className={`px-2.5 py-1 rounded-md transition ${
                  pieMetric === 'count' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Count
              </button>
              <button
                onClick={() => setPieMetric('amount')}
                className={`px-2.5 py-1 rounded-md transition ${
                  pieMetric === 'amount' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                Revenue ($)
              </button>
            </div>
          </div>

          {statusList.length > 0 ? (
            <>
              <div className="relative h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusList}
                      dataKey={pieMetric}
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                      onClick={(entry) =>
                        setSelectedStatus((prev) => (prev === entry.status ? null : entry.status))
                      }
                      label={
                        showLabels
                          ? ({ percent }) => (percent >= 0.05 ? `${(percent * 100).toFixed(0)}%` : '')
                          : false
                      }
                      labelLine={false}
                      className="cursor-pointer focus:outline-none"
                    >
                      {statusList.map((entry, idx) => {
                        const dimmed = selectedStatus && selectedStatus !== entry.status;
                        return (
                          <Cell
                            key={entry.status}
                            fill={BI_PALETTE[idx % BI_PALETTE.length]}
                            opacity={dimmed ? 0.3 : 1}
                            stroke={selectedStatus === entry.status ? '#0f172a' : '#fff'}
                            strokeWidth={selectedStatus === entry.status ? 2 : 1}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      formatter={(val, name) =>
                        pieMetric === 'amount'
                          ? [`$${Number(val).toLocaleString()}`, name]
                          : [`${val} invoices`, name]
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                    {pieMetric === 'amount' ? compactCurrency(totalPieSum) : stats.total_invoices}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {pieMetric === 'amount' ? 'Total Value' : 'Invoices'}
                  </span>
                </div>
              </div>

              {/* Power BI Matrix Legend */}
              <div className="mt-2 border-t border-slate-100 pt-2 overflow-y-auto max-h-36">
                <table className="w-full text-[11px]">
                  <thead className="text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="text-left py-1">Status</th>
                      <th className="text-right py-1">Count</th>
                      <th className="text-right py-1">Value</th>
                      <th className="text-right py-1">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {statusList.map((item, idx) => {
                      const share = (((item[pieMetric] || 0) / totalPieSum) * 100).toFixed(1);
                      const isSel = selectedStatus === item.status;
                      return (
                        <tr
                          key={item.status}
                          onClick={() => setSelectedStatus(isSel ? null : item.status)}
                          className={`cursor-pointer hover:bg-slate-50 ${isSel ? 'bg-blue-50 font-bold' : ''}`}
                        >
                          <td className="py-1.5 flex items-center gap-2 text-slate-800">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: BI_PALETTE[idx % BI_PALETTE.length] }}
                            />
                            {item.status}
                          </td>
                          <td className="py-1.5 text-right tabular-nums text-slate-700">{item.count}</td>
                          <td className="py-1.5 text-right tabular-nums text-slate-700">{compactCurrency(item.amount)}</td>
                          <td className="py-1.5 text-right tabular-nums font-semibold text-slate-900">{share}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500">No invoice records yet.</div>
          )}
        </div>
      </div>

      {/* Row 2: Horizontal BI Aging Bar Graph + Renewal Radar + Governance Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 5-col AR Aging Horizontal Bar Graph */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">AR Aging Exposure Bar Graph</h2>
              <p className="text-[11px] text-slate-500">Outstanding balance ($) grouped by overdue age</p>
            </div>
            <Link to="/payments" className="text-xs font-semibold text-blue-600 hover:underline">
              Monitor →
            </Link>
          </div>

          {stats.aging_buckets?.length > 0 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.aging_buckets}
                  layout="vertical"
                  margin={{ top: 4, right: 56, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={compactCurrency} />
                  <YAxis type="category" dataKey="bucket" width={98} tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val, _, props) => [
                      `$${Number(val).toLocaleString()} (${props.payload.count} inv)`,
                      'Exposure',
                    ]}
                  />
                  <Bar dataKey="amount" radius={[0, 6, 6, 0]} barSize={24}>
                    {stats.aging_buckets.map((_, idx) => (
                      <Cell key={idx} fill={AGING_COLORS[idx % AGING_COLORS.length]} />
                    ))}
                    {showLabels && (
                      <LabelList
                        dataKey="amount"
                        position="right"
                        formatter={compactCurrency}
                        style={{ fontSize: 11, fill: '#0f172a', fontWeight: 700 }}
                      />
                    )}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500">No open receivables.</div>
          )}
        </div>

        {/* 4-col Expiring Contracts Radar */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-amber-600" /> Contract Renewal Radar
              </h2>
              <p className="text-[11px] text-slate-500">Upcoming commercial expirations</p>
            </div>
            <Link to="/contracts" className="text-xs font-semibold text-blue-600 hover:underline">
              All →
            </Link>
          </div>

          {stats.expiring_contracts_list?.length > 0 ? (
            <div className="space-y-2">
              {stats.expiring_contracts_list.map((c) => (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 hover:bg-amber-50/70 border border-slate-200/80 hover:border-amber-200 transition"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900">{c.contract_number}</div>
                    <div className="text-[11px] text-slate-500 truncate">{c.vendor_name}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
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

        {/* 3-col Governance & Audit Timeline */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <History className="w-4 h-4 text-blue-600" /> Audit Feed
              </h2>
              <p className="text-[11px] text-slate-500">Live governance log</p>
            </div>
            <Link to="/notifications" className="text-xs font-semibold text-blue-600 hover:underline">
              Log →
            </Link>
          </div>

          {stats.recent_activity?.length > 0 ? (
            <div className="relative pl-3.5 border-l border-slate-200 space-y-3">
              {stats.recent_activity.slice(0, 5).map((ev) => (
                <div key={ev.id} className="relative text-[11px]">
                  <span className="absolute -left-[19px] top-1 w-2 h-2 rounded-full bg-blue-600 ring-4 ring-white" />
                  <div className="font-semibold text-slate-900 truncate">{ev.action}</div>
                  <div className="text-slate-500 flex items-center justify-between gap-2">
                    <span className="truncate">{ev.entity_type}</span>
                    <span className="shrink-0 text-[10px]">{new Date(ev.timestamp).toLocaleTimeString()}</span>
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
      <div className="bg-white rounded-xl border border-slate-200/90 p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-xs text-slate-900">Multi-Agent Revenue Pipeline Ready</h3>
            <p className="text-[11px] text-slate-500">
              Launch contract extraction, 3-way PO validation, overdue monitoring, or BI reporting with one click.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/invoices" className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50">
            Review Flagged Invoices
          </Link>
          <Link to="/agents" className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">
            Open Agent Orchestrator →
          </Link>
        </div>
      </div>
    </div>
  );
}
