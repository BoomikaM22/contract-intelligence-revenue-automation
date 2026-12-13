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
import { Card, CardHeader, PageHeader } from '../components/ui';
import {
  AXIS_TICK_STYLE,
  CHART_COLORS,
  EnterpriseChartTooltip,
  formatCompactCurrency,
  GRID_STYLE,
} from '../utils/chartTheme';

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

  if (loading) return <div className="text-[13px] text-[#64748B]">Loading analytics...</div>;

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <PageHeader
        title="Business & Model Intelligence"
        subtitle="Revenue trends, vendor spend ranking, 3-way PO match distribution, and duplicate detection metrics"
      />

      {metrics && (
        <Card>
          <CardHeader
            title={`Duplicate Invoice Detection Evaluation (n = ${metrics.evaluated_count})`}
            subtitle="Precision, recall, F1-score, and confusion matrix over labeled invoice scenarios"
          />
          <div className="p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[12px] text-[#64748B] font-medium">Precision</div>
              <div className="text-[22px] font-semibold text-[#0F172A] mt-1 tabular-nums">{(metrics.precision * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-2.5 overflow-hidden">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: `${metrics.precision * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[12px] text-[#64748B] font-medium">Recall</div>
              <div className="text-[22px] font-semibold text-[#0F172A] mt-1 tabular-nums">{(metrics.recall * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-2.5 overflow-hidden">
                <div className="h-full bg-[#16A34A] rounded-full" style={{ width: `${metrics.recall * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[12px] text-[#64748B] font-medium">F1-Score</div>
              <div className="text-[22px] font-semibold text-[#0F172A] mt-1 tabular-nums">{(metrics.f1_score * 100).toFixed(1)}%</div>
              <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-2.5 overflow-hidden">
                <div className="h-full bg-[#172554] rounded-full" style={{ width: `${metrics.f1_score * 100}%` }} />
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="text-[12px] text-[#64748B] font-medium">Confusion Matrix (TP / FP / FN)</div>
              <div className="text-[18px] font-semibold text-[#0F172A] mt-2 tabular-nums">
                {metrics.true_positives || 0} / {metrics.false_positives || 0} / {metrics.false_negatives || 0}
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Monthly Billed vs Collected vs Outstanding"
            subtitle="Clustered revenue columns with outstanding trajectory line"
          />
          <div className="p-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={revenue?.monthly_series || []} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid {...GRID_STYLE} vertical={false} />
                <XAxis dataKey="month" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                <Tooltip content={<EnterpriseChartTooltip />} cursor={{ fill: '#F1F5F9' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="billed" name="Billed ($)" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="collected" name="Collected ($)" fill="#172554" radius={[4, 4, 0, 0]} barSize={20} />
                <Line type="monotone" dataKey="outstanding" name="Outstanding ($)" stroke="#D97706" strokeWidth={2.2} dot={{ r: 3.5, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="3-Way PO Matching Breakdown"
            subtitle="Share of exact matches vs discrepancies"
          />
          <div className="p-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invStats?.by_po_match || []}
                  dataKey="count"
                  nameKey="match_status"
                  cx="50%"
                  cy="44%"
                  innerRadius={54}
                  outerRadius={84}
                  paddingAngle={2}
                  label={({ percent }) => (percent >= 0.05 ? `${(percent * 100).toFixed(0)}%` : '')}
                  labelLine={false}
                >
                  {(invStats?.by_po_match || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <CardHeader
            title="Top 10 Vendors by Billed Revenue"
            subtitle="Ranked horizontal bar comparison"
          />
          <div className="p-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenue?.top_vendors || []} layout="vertical" margin={{ left: 95, right: 60 }}>
                <CartesianGrid {...GRID_STYLE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK_STYLE} axisLine={false} tickLine={false} tickFormatter={formatCompactCurrency} />
                <YAxis type="category" dataKey="vendor" width={150} tick={{ fontSize: 11, fill: '#0F172A', fontWeight: 500 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  formatter={(v) => [`$${Number(v).toLocaleString()}`, 'Total Billed']}
                />
                <Bar dataKey="total_billed" name="Total Billed" fill="#2563EB" radius={[0, 4, 4, 0]} barSize={18}>
                  <LabelList dataKey="total_billed" position="right" formatter={formatCompactCurrency} style={{ fontSize: 11, fill: '#0F172A', fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            title="Duplicate Screening Mix"
            subtitle="Confirmed vs Potential duplicates"
          />
          <div className="p-5 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={invStats?.by_duplicate_status || []}
                  dataKey="count"
                  nameKey="duplicate_status"
                  cx="50%"
                  cy="44%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                  label={({ count }) => count}
                >
                  {(invStats?.by_duplicate_status || []).map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[(idx + 1) % CHART_COLORS.length]} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
