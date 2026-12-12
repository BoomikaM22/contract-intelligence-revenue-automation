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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Business &amp; Model Analytics</h1>
        <p className="text-sm text-slate-500">Revenue trends, vendor spend, PO match breakdown, and duplicate detection metrics</p>
      </div>

      {/* Duplicate Detection Precision/Recall/F1 */}
      {metrics && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-3">
            Duplicate Invoice Detection Evaluation (n = {metrics.evaluated_count})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">Precision</div>
              <div className="text-xl font-bold text-indigo-700">{(metrics.precision * 100).toFixed(1)}%</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">Recall</div>
              <div className="text-xl font-bold text-emerald-700">{(metrics.recall * 100).toFixed(1)}%</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">F1-Score</div>
              <div className="text-xl font-bold text-slate-900">{(metrics.f1_score * 100).toFixed(1)}%</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">TP / FP / FN</div>
              <div className="text-sm font-semibold text-slate-800 mt-1">
                {metrics.true_positives || 0} / {metrics.false_positives || 0} / {metrics.false_negatives || 0}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">Billed vs Collected vs Outstanding Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenue?.monthly_series || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
                <Legend />
                <Line type="monotone" dataKey="billed" stroke="#4f46e5" strokeWidth={2} />
                <Line type="monotone" dataKey="collected" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="outstanding" stroke="#f59e0b" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">PO Matching Breakdown</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={invStats?.by_po_match || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="match_status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Top Vendors by Total Billed Revenue</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenue?.top_vendors || []} layout="vertical" margin={{ left: 90 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="vendor" width={140} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `$${Number(v).toLocaleString()}`} />
              <Bar dataKey="total_billed" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
