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
import { Button, Card, CardHeader, PageHeader, SELECT_CLS } from '../components/ui';
import {
  AGING_SERIES_COLORS,
  AXIS_TICK_STYLE,
  CHART_COLORS,
  EnterpriseChartTooltip,
  formatCompactCurrency,
  GRID_STYLE,
} from '../utils/chartTheme';

function KpiCard({ title, value, subtitle, badge, badgeTone = 'neutral', icon: Icon, sparkData = [], sparkKey = 'billed', to }) {
  const badgeClasses = {
    neutral: 'bg-[#F1F5F9] text-[#0F172A] border-[#E2E8F0]',
    info: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
    success: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
    warning: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  };

  return (
    <Link
      to={to || '#'}
      className="group bg-[#FFFFFF] rounded-xl border border-[#E2E8F0] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#2563EB]/50 transition-colors flex flex-col justify-between"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium text-[#64748B]">{title}</span>
        <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] text-[#1E293B] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[24px] leading-tight font-semibold text-[#0F172A] tracking-tight tabular-nums">
            {value}
          </p>
          {badge && (
            <span className={`inline-block mt-2 px-2 py-0.5 rounded-full text-[11px] font-medium border ${badgeClasses[badgeTone]}`}>
              {badge}
            </span>
          )}
        </div>

        {sparkData.length > 1 && (
          <div className="w-20 h-9 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sparkData}>
                <Area
                  type="monotone"
                  dataKey={sparkKey}
                  stroke="#2563EB"
                  strokeWidth={1.6}
                  fill="#2563EB"
                  fillOpacity={0.08}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-[12px] text-[#64748B]">
        <span className="truncate">{subtitle}</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-[#94A3B8] group-hover:text-[#2563EB] shrink-0 transition-colors" />
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [chartType, setChartType] = useState('combo');
  const [pieMetric, setPieMetric] = useState('count');
  const [showLabels, setShowLabels] = useState(false);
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
      <div className="space-y-5 max-w-[1440px] mx-auto">
        <div className="h-24 bg-white border border-[#E2E8F0] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-36 bg-white rounded-xl border border-[#E2E8F0] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-6 text-[#DC2626] max-w-[1440px] mx-auto">
        <p className="font-semibold text-[15px]">Unable to load dashboard</p>
        <p className="text-[13px] mt-1">{error}</p>
        <Button variant="danger" size="sm" onClick={loadDashboard} className="mt-3">
          Retry
        </Button>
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
      {/* Clean Enterprise Page Header */}
      <PageHeader
        title="Executive Revenue & Contract Intelligence"
        subtitle={`${user?.organization_name || 'Enterprise Workspace'} • Live MongoDB & Relational Ledger Telemetry`}
        breadcrumb={
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Workspace Overview</span>
          </span>
        }
        actions={
          <>
            {isEmpty && (
              <Button variant="success" size="md" onClick={handleSeedDemo} disabled={seeding}>
                {seeding ? 'Seeding...' : 'Load Synthetic Dataset'}
              </Button>
            )}
            <Link to="/upload">
              <Button variant="primary" size="md">
                <UploadCloud className="w-4 h-4" /> Upload Document
              </Button>
            </Link>
            <Link to="/assistant">
              <Button variant="secondary" size="md">
                <Bot className="w-4 h-4 text-[#2563EB]" /> Ask AI (RAG)
              </Button>
            </Link>
            <Button variant="secondary" size="md" onClick={loadDashboard} title="Refresh telemetry">
              <RefreshCw className="w-4 h-4 text-[#64748B]" />
            </Button>
          </>
        }
      />

      {/* Portfolio Collection Summary Strip */}
      <Card className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-[13px]">
          <div>
            <span className="text-[#64748B]">Collected Revenue</span>
            <div className="text-[18px] font-semibold text-[#0F172A] tabular-nums">
              ${Number(stats.collected_revenue).toLocaleString()}
            </div>
          </div>
          <div className="h-8 w-px bg-[#E2E8F0] hidden sm:block" />
          <div>
            <span className="text-[#64748B]">Payment Collection Rate</span>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-[18px] font-semibold text-[#0F172A] tabular-nums">
                {stats.payment_collection_rate}%
              </span>
              <div className="w-32 h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, stats.payment_collection_rate))}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Slicers & Chart Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#64748B]">
            <Filter className="w-3.5 h-3.5 text-[#2563EB]" /> Slicers:
          </span>
          <select
            value={selectedMonth || ''}
            onChange={(e) => setSelectedMonth(e.target.value || null)}
            className={`${SELECT_CLS} h-8 text-[12px] bg-[#F8FAFC]`}
          >
            <option value="">All Months ({monthlyList.length})</option>
            {monthlyList.map((m) => (
              <option key={m.month} value={m.month}>{m.month}</option>
            ))}
          </select>

          <button
            onClick={() => setShowLabels((v) => !v)}
            className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-[12px] font-medium border transition-colors ${
              showLabels
                ? 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]'
                : 'bg-[#FFFFFF] text-[#64748B] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" /> Labels: {showLabels ? 'ON' : 'OFF'}
          </button>

          {(selectedStatus || selectedMonth) && (
            <button
              onClick={() => {
                setSelectedStatus(null);
                setSelectedMonth(null);
              }}
              className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg text-[12px] font-medium bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] hover:bg-rose-100"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </Card>

      {/* Status Slicer Pills */}
      {statusList.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {statusList.map((s, idx) => {
            const active = selectedStatus === s.status;
            return (
              <button
                key={s.status}
                onClick={() => setSelectedStatus(active ? null : s.status)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                  active
                    ? 'bg-[#172554] text-white border-[#172554]'
                    : 'bg-[#FFFFFF] text-[#64748B] border-[#E2E8F0] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                />
                {s.status}
              </button>
            );
          })}
        </div>
      )}

      {activeStatusRow && (
        <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#172554] animate-fade-in">
          <div>
            <strong>Filter Active ({activeStatusRow.status}):</strong>{' '}
            {activeStatusRow.count} invoices totaling{' '}
            <strong>${Number(activeStatusRow.amount || 0).toLocaleString()}</strong> (
            {((activeStatusRow.count / Math.max(1, stats.total_invoices)) * 100).toFixed(1)}% of total invoices)
          </div>
          <Link to="/invoices" className="font-semibold text-[#2563EB] hover:underline">
            View in Invoices →
          </Link>
        </div>
      )}

      {/* 4 Uniform Enterprise KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Commercial Contracts"
          value={stats.total_contracts}
          badge={`${stats.active_contracts} Active`}
          badgeTone="info"
          subtitle={`${stats.expiring_contracts} expiring soon`}
          icon={FileCheck2}
          sparkData={monthlyList}
          sparkKey="billed"
          to="/contracts"
        />
        <KpiCard
          title="Total Revenue Billed"
          value={`$${Number(stats.total_revenue).toLocaleString()}`}
          badge={`${stats.total_invoices} Invoices`}
          badgeTone="success"
          subtitle={`$${Number(stats.collected_revenue).toLocaleString()} collected`}
          icon={DollarSign}
          sparkData={monthlyList}
          sparkKey="collected"
          to="/analytics"
        />
        <KpiCard
          title="Outstanding Receivables"
          value={`$${Number(stats.outstanding_revenue).toLocaleString()}`}
          badge={`${stats.overdue_invoices} Overdue`}
          badgeTone="warning"
          subtitle="Open ledger balance"
          icon={Clock}
          sparkData={monthlyList}
          sparkKey="outstanding"
          to="/payments"
        />
        <KpiCard
          title="Pending Human Approvals"
          value={stats.pending_approvals}
          badge="Approval Gate"
          badgeTone="danger"
          subtitle="Mismatches, duplicates & review"
          icon={AlertTriangle}
          sparkData={monthlyList}
          sparkKey="collection_rate"
          to="/invoices"
        />
      </div>

      {/* Main Charts: 7-col Revenue Trend + 5-col Invoice Status Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader
            title="Revenue Performance & Collection Rate (%)"
            subtitle="Monthly billed and collected revenue with collection efficiency trend"
            action={
              <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 text-[12px] font-medium">
                {[
                  { id: 'combo', label: 'Combo' },
                  { id: 'bar', label: 'Bar' },
                  { id: 'area', label: 'Area' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setChartType(m.id)}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      chartType === m.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            }
          />

          <div className="p-5 flex-1">
            {filteredMonthly.length > 0 ? (
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'combo' ? (
                    <ComposedChart data={filteredMonthly} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid {...GRID_STYLE} vertical={false} />
                      <XAxis dataKey="month" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
                      <YAxis yAxisId="left" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={[0, 100]}
                        tick={AXIS_TICK_STYLE}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip content={<EnterpriseChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
                      <Legend wrapperStyle={{ fontSize: '12px', color: '#64748B' }} />
                      <Bar yAxisId="left" dataKey="billed" name="Billed ($)" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={20}>
                        {showLabels && (
                          <LabelList dataKey="billed" position="top" formatter={formatCompactCurrency} style={{ fontSize: 10, fill: '#1E293B', fontWeight: 500 }} />
                        )}
                      </Bar>
                      <Bar yAxisId="left" dataKey="collected" name="Collected ($)" fill="#172554" radius={[4, 4, 0, 0]} barSize={20}>
                        {showLabels && (
                          <LabelList dataKey="collected" position="top" formatter={formatCompactCurrency} style={{ fontSize: 10, fill: '#475569', fontWeight: 500 }} />
                        )}
                      </Bar>
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="collection_rate"
                        name="Collection Rate (%)"
                        stroke="#16A34A"
                        strokeWidth={2.2}
                        dot={{ r: 3.5, fill: '#16A34A', strokeWidth: 2, stroke: '#FFFFFF' }}
                      />
                    </ComposedChart>
                  ) : chartType === 'bar' ? (
                    <BarChart data={filteredMonthly} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid {...GRID_STYLE} vertical={false} />
                      <XAxis dataKey="month" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
                      <YAxis tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                      <Tooltip content={<EnterpriseChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="billed" name="Billed ($)" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={18}>
                        {showLabels && <LabelList dataKey="billed" position="top" formatter={formatCompactCurrency} style={{ fontSize: 10, fill: '#1E293B' }} />}
                      </Bar>
                      <Bar dataKey="collected" name="Collected ($)" fill="#16A34A" radius={[4, 4, 0, 0]} barSize={18}>
                        {showLabels && <LabelList dataKey="collected" position="top" formatter={formatCompactCurrency} style={{ fontSize: 10, fill: '#16A34A' }} />}
                      </Bar>
                      <Bar dataKey="outstanding" name="Outstanding ($)" fill="#94A3B8" radius={[4, 4, 0, 0]} barSize={18} />
                    </BarChart>
                  ) : (
                    <AreaChart data={filteredMonthly} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="stripeBlue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="stripeNavy" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#16A34A" stopOpacity={0.14} />
                          <stop offset="95%" stopColor="#16A34A" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid {...GRID_STYLE} vertical={false} />
                      <XAxis dataKey="month" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
                      <YAxis tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                      <Tooltip content={<EnterpriseChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area type="monotone" dataKey="billed" name="Billed ($)" stroke="#2563EB" strokeWidth={2} fill="url(#stripeBlue)" />
                      <Area type="monotone" dataKey="collected" name="Collected ($)" stroke="#16A34A" strokeWidth={2} fill="url(#stripeNavy)" />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-[13px] text-[#64748B]">
                No monthly invoice data yet.
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader
            title="Invoice Status Distribution"
            subtitle="Click a slice to cross-filter details"
            action={
              <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 text-[12px] font-medium">
                <button
                  onClick={() => setPieMetric('count')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    pieMetric === 'count' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  Count
                </button>
                <button
                  onClick={() => setPieMetric('amount')}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    pieMetric === 'amount' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  Revenue ($)
                </button>
              </div>
            }
          />

          <div className="p-5 flex-1 flex flex-col">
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
                        innerRadius={58}
                        outerRadius={84}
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
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
                              opacity={dimmed ? 0.3 : 1}
                              stroke="#FFFFFF"
                              strokeWidth={2}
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
                    <span className="text-[20px] font-semibold text-[#0F172A] tabular-nums">
                      {pieMetric === 'amount' ? formatCompactCurrency(totalPieSum) : stats.total_invoices}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {pieMetric === 'amount' ? 'Total Value' : 'Invoices'}
                    </span>
                  </div>
                </div>

                <div className="mt-2 border-t border-[#E2E8F0] pt-2 overflow-y-auto max-h-36">
                  <table className="w-full text-[12px]">
                    <thead className="text-[#94A3B8] uppercase text-[10px]">
                      <tr>
                        <th className="text-left py-1 font-semibold">Status</th>
                        <th className="text-right py-1 font-semibold">Count</th>
                        <th className="text-right py-1 font-semibold">Value</th>
                        <th className="text-right py-1 font-semibold">Share</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {statusList.map((item, idx) => {
                        const share = (((item[pieMetric] || 0) / totalPieSum) * 100).toFixed(1);
                        const isSel = selectedStatus === item.status;
                        return (
                          <tr
                            key={item.status}
                            onClick={() => setSelectedStatus(isSel ? null : item.status)}
                            className={`cursor-pointer hover:bg-[#F8FAFC] ${isSel ? 'bg-[#EFF6FF] font-semibold' : ''}`}
                          >
                            <td className="py-1.5 flex items-center gap-2 text-[#0F172A]">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                              />
                              {item.status}
                            </td>
                            <td className="py-1.5 text-right tabular-nums text-[#64748B]">{item.count}</td>
                            <td className="py-1.5 text-right tabular-nums text-[#64748B]">{formatCompactCurrency(item.amount)}</td>
                            <td className="py-1.5 text-right tabular-nums font-medium text-[#0F172A]">{share}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[13px] text-[#64748B]">No invoice records yet.</div>
            )}
          </div>
        </Card>
      </div>

      {/* Row 2: AR Aging + Contract Renewal Radar + Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5">
          <CardHeader
            title="AR Aging Exposure Bar Graph"
            subtitle="Outstanding balance ($) by overdue age"
            action={
              <Link to="/payments" className="text-[12px] font-medium text-[#2563EB] hover:underline">
                Monitor →
              </Link>
            }
          />
          <div className="p-5">
            {stats.aging_buckets?.length > 0 ? (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.aging_buckets}
                    layout="vertical"
                    margin={{ top: 4, right: 56, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid {...GRID_STYLE} horizontal={false} />
                    <XAxis type="number" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                    <YAxis type="category" dataKey="bucket" width={98} tick={{ fontSize: 11, fill: '#0F172A', fontWeight: 500 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      formatter={(val, _, props) => [
                        `$${Number(val).toLocaleString()} (${props.payload.count} inv)`,
                        'Exposure',
                      ]}
                    />
                    <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={20}>
                      {stats.aging_buckets.map((_, idx) => (
                        <Cell key={idx} fill={AGING_SERIES_COLORS[idx % AGING_SERIES_COLORS.length]} />
                      ))}
                      <LabelList
                        dataKey="amount"
                        position="right"
                        formatter={formatCompactCurrency}
                        style={{ fontSize: 11, fill: '#0F172A', fontWeight: 600 }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-52 flex items-center justify-center text-[13px] text-[#64748B]">No open receivables.</div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-[#D97706]" /> Contract Renewal Radar
              </span>
            }
            subtitle="Upcoming commercial expirations"
            action={
              <Link to="/contracts" className="text-[12px] font-medium text-[#2563EB] hover:underline">
                All →
              </Link>
            }
          />
          <div className="p-4">
            {stats.expiring_contracts_list?.length > 0 ? (
              <div className="divide-y divide-[#F1F5F9]">
                {stats.expiring_contracts_list.map((c) => (
                  <Link
                    key={c.id}
                    to={`/contracts/${c.id}`}
                    className="flex items-center justify-between gap-3 py-2.5 px-2 rounded-lg hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#0F172A]">{c.contract_number}</div>
                      <div className="text-[12px] text-[#64748B] truncate">{c.vendor_name}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] text-[11px] font-medium">
                        {c.expiry_date}
                      </span>
                      {c.contract_value != null && (
                        <div className="text-[12px] font-medium text-[#0F172A] mt-0.5 tabular-nums">
                          ${Number(c.contract_value).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-[13px] text-[#64748B] py-10 text-center">No contracts expiring soon.</div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader
            title={
              <span className="inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#2563EB]" /> Audit Feed
              </span>
            }
            subtitle="Live governance log"
            action={
              <Link to="/notifications" className="text-[12px] font-medium text-[#2563EB] hover:underline">
                Log →
              </Link>
            }
          />
          <div className="p-5">
            {stats.recent_activity?.length > 0 ? (
              <div className="relative pl-3.5 border-l border-[#E2E8F0] space-y-3.5">
                {stats.recent_activity.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="relative text-[12px]">
                    <span className="absolute -left-[19px] top-1.5 w-2 h-2 rounded-full bg-[#2563EB] ring-4 ring-white" />
                    <div className="font-medium text-[#0F172A] truncate">{ev.action}</div>
                    <div className="text-[#64748B] flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate">{ev.entity_type}</span>
                      <span className="shrink-0 tabular-nums">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[13px] text-[#64748B] py-10 text-center">No recent audit events.</div>
            )}
          </div>
        </Card>
      </div>

      {/* Bottom AI Workflow Strip */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-[13px] text-[#0F172A]">Multi-Agent Revenue Pipeline Ready</h3>
            <p className="text-[12px] text-[#64748B]">
              Launch contract extraction, 3-way PO validation, overdue monitoring, or BI reporting with one click.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/invoices">
            <Button variant="secondary" size="sm">Review Flagged Invoices</Button>
          </Link>
          <Link to="/agents">
            <Button variant="navy" size="sm">Open Agent Orchestrator →</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
