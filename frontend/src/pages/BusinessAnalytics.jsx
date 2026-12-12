import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';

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
        <h1 className="text-2xl font-bold text-slate-900">Business &amp; Model Analytics</h1>
        <p className="text-sm text-slate-500">Revenue trends, vendor spend, PO match breakdown, and duplicate detection metrics</p>
      </div>

      {/* Duplicate Detection Precision/Recall/F1 */}
      {metrics && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm card-hover">
          <h2 className="text-base font-bold text-slate-900 mb-4">
            Duplicate Invoice Detection Evaluation (n = {metrics.evaluated_count})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100">
              <div className="text-xs text-slate-600 font-medium">Precision</div>
              <div className="text-2xl font-bold text-indigo-700 mt-1 tabular-nums">{(metrics.precision * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-indigo-200/60 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${metrics.precision * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-xs text-slate-600 font-medium">Recall</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{(metrics.recall * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-emerald-200/60 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${metrics.recall * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600 font-medium">F1-Score</div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{(metrics.f1_score * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full mt-2 overflow-hidden">
                <div className="h-full bg-slate-800 rounded-full" style={{ width: `${metrics.f1_score * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-600 font-medium">Confusion Matrix (TP / FP / FN)</div>
              <div className="text-lg font-bold text-slate-800 mt-2 tabular-nums">
                {metrics.true_positives || 0} / {metrics.false_positives || 0} / {metrics.false_negatives || 0}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm card-hover">
          <h2 className="text-base font-bold text-slate-900 mb-4">Billed vs Collected vs Outstanding Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue?.monthly_series || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="billed" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="outstanding" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm card-hover">
          <h2 className="text-base font-bold text-slate-900 mb-4">PO Matching Breakdown</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={invStats?.by_po_match || []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="match_status" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm card-hover">
        <h2 className="text-base font-bold text-slate-900 mb-4">Top Vendors by Total Billed Revenue</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenue?.top_vendors || []} layout="vertical" margin={{ left: 90 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="vendor" width={140} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
              <Bar dataKey="total_billed" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
