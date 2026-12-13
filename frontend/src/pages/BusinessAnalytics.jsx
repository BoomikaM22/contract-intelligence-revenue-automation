import React, { useEffect, useState } from 'react';
import {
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

const BI_COLORS = ['#118DFF', '#00B294', '#F2C80F', '#E66C37', '#744EC2', '#D64550'];

const compactUsd = (v) => {
  const n = Number(v || 0);
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n.toFixed(0)}`;
};

export default function BusinessAnalytics() {
  const [revenue, setRevenue] = useState(null);
  const [invStats, setInvStats] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/revenue'),
      api.get('/analytics/invoices'),
      api.get('/invoices/detection-metrics'),
    ])
      .then(([r, i, m]) => {
        setRevenue(r.data);
        setInvStats(i.data);
        setMetrics(m.data);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-sm text-slate-500">Loading analytics...</div>;

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Business &amp; Model Intelligence</h1>
        <p className="text-sm text-slate-500">
          Power BI &amp; Tableau-style revenue trends, vendor ranking, PO match donuts, and ML detection metrics
        </p>
      </div>

      {/* Duplicate Detection Precision/Recall/F1 */}
      {metrics && (
        <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-6 shadow-sm card-hover">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
            Duplicate Invoice Detection Evaluation (n = {metrics.evaluated_count})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100">
              <div className="text-xs text-slate-600 font-medium">Precision</div>
              <div className="text-2xl font-extrabold text-blue-700 mt-1 tabular-nums">{(metrics.precision * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-blue-200/60 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${metrics.precision * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-xs text-slate-600 font-medium">Recall</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">{(metrics.recall * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-emerald-200/60 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${metrics.recall * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600 font-medium">F1-Score</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{(metrics.f1_score * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-slate-800 rounded-full" style={{ width: `${metrics.f1_score * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600 font-medium">Confusion Matrix (TP / FP / FN)</div>
              <div className="text-lg font-extrabold text-slate-800 mt-2 tabular-nums">
                {metrics.true_positives || 0} / {metrics.false_positives || 0} / {metrics.false_negatives || 0}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Row 1: Combo Revenue Trend + PO Match Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Monthly Billed vs Collected vs Outstanding</h2>
          <p className="text-xs text-slate-500 mb-4">Clustered revenue columns with outstanding trajectory line</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={revenue?.monthly_series || []} margin={{ top: 14, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={compactUsd} />
                <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="billed" name="Billed ($)" fill="#118DFF" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="collected" name="Collected ($)" fill="#00B294" radius={[4, 4, 0, 0]} barSize={20} />
                <Line type="monotone" dataKey="outstanding" name="Outstanding ($)" stroke="#E66C37" strokeWidth={2.5} dot={{ r: 4 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-1">3-Way PO Matching Breakdown</h2>
          <p className="text-xs text-slate-500 mb-3">Share of exact matches vs discrepancies</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invStats?.by_po_match || []}
                  dataKey="count"
                  nameKey="match_status"
                  cx="50%"
                  cy="45%"
                  innerRadius={50}
                  outerRadius={82}
                  paddingAngle={2}
                  label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {(invStats?.by_po_match || []).map((_, idx) => (
                    <Cell key={idx} fill={BI_COLORS[idx % BI_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Tableau Ranked Vendor Spend + Duplicate Screening Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Top 10 Vendors by Billed Revenue</h2>
          <p className="text-xs text-slate-500 mb-4">Ranked horizontal bar comparison with dollar data labels</p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenue?.top_vendors || []} layout="vertical" margin={{ left: 95, right: 60 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={compactUsd} />
                <YAxis type="category" dataKey="vendor" width={150} tick={{ fontSize: 11, fill: '#334155', fontWeight: 500 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                <Bar dataKey="total_billed" name="Total Billed" radius={[0, 6, 6, 0]} barSize={18}>
                  {(revenue?.top_vendors || []).map((_, idx) => (
                    <Cell key={idx} fill={BI_COLORS[idx % BI_COLORS.length]} />
                  ))}
                  <LabelList dataKey="total_billed" position="right" formatter={compactUsd} style={{ fontSize: 11, fill: '#0f172a', fontWeight: 700 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200/90 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-1">Duplicate Screening Mix</h2>
          <p className="text-xs text-slate-500 mb-3">Confirmed vs Potential duplicates</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invStats?.by_duplicate_status || []}
                  dataKey="count"
                  nameKey="duplicate_status"
                  cx="50%"
                  cy="45%"
                  outerRadius={82}
                  label={({ count }) => count}
                >
                  {(invStats?.by_duplicate_status || []).map((_, idx) => (
                    <Cell key={idx} fill={BI_COLORS[(idx + 1) % BI_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
