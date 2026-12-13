import React from 'react';

// Disciplined Enterprise SaaS Chart Palette (Stripe / Ramp / Mercury style)
export const CHART_COLORS = [
  '#2563EB', // Professional Blue (Primary)
  '#16A34A', // Success Green
  '#D97706', // Warning Amber
  '#DC2626', // Danger Red
  '#172554', // Deep Navy
  '#64748B', // Slate
  '#0EA5E9', // Sky Accent
  '#94A3B8', // Muted Slate
];

export const AGING_SERIES_COLORS = ['#16A34A', '#D97706', '#EA580C', '#DC2626'];

export const AXIS_TICK_STYLE = {
  fontSize: 11,
  fill: '#64748B',
  fontWeight: 500,
};

export const GRID_STYLE = {
  stroke: '#E2E8F0',
  strokeDasharray: '3 3',
};

export function formatCompactCurrency(val) {
  const num = Number(val || 0);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${Math.round(num / 1_000)}k`;
  return `$${num.toFixed(0)}`;
}

export function EnterpriseChartTooltip({ active, payload, label, valuePrefix = '$' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0F172A] text-white px-3.5 py-2.5 rounded-lg shadow-lg border border-[#1E293B] text-xs space-y-1.5">
      {label && (
        <div className="font-semibold text-slate-200 border-b border-slate-700/80 pb-1">
          {label}
        </div>
      )}
      {payload.map((entry, idx) => {
        const isPct = entry.dataKey === 'collection_rate';
        const formatted = isPct
          ? `${entry.value}%`
          : valuePrefix
          ? `${valuePrefix}${Number(entry.value || 0).toLocaleString()}`
          : Number(entry.value || 0).toLocaleString();
        return (
          <div key={`${entry.dataKey}-${idx}`} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-2 text-slate-300">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || CHART_COLORS[idx % CHART_COLORS.length] }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-white">{formatted}</span>
          </div>
        );
      })}
    </div>
  );
}
