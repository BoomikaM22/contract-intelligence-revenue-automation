import React from 'react';

// Editorial Mint-Teal Fintech Palette (Finora-inspired aesthetic)
export const CHART_COLORS = [
  '#176B5E', // Primary Deep Emerald Teal
  '#3B9385', // Seafoam Teal
  '#EAB308', // Warm Amber
  '#F43F5E', // Soft Coral Rose
  '#0F766E', // Rich Teal
  '#6B7280', // Cool Slate
  '#14B8A6', // Bright Teal
  '#9CA3AF', // Muted Slate
];

export const AGING_SERIES_COLORS = ['#176B5E', '#EAB308', '#F97316', '#F43F5E'];

export const AXIS_TICK_STYLE = {
  fontSize: 11,
  fill: '#6B7280',
  fontWeight: 500,
};

export const GRID_STYLE = {
  stroke: '#E5EFEF',
  strokeDasharray: '3 3',
};

export function formatCompactCurrency(val) {
  const num = Number(val || 0);
  if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `$${Math.round(num / 1_000)}k`;
  return `$${num.toFixed(0)}`;
}

// Custom SVG Dot-Matrix Column shape for Recharts <Bar shape={<DotMatrixBar />} />
export function DotMatrixBar({ x, y, width, height, fill = '#5A958D' }) {
  if (!width || !height || height <= 2) return null;
  const cols = Math.max(2, Math.min(4, Math.floor(width / 7)));
  const r = Math.min(2.6, Math.max(1.8, (width / cols - 2.5) / 2));
  const stepY = r * 2 + 2.8;
  const stepX = width / cols;
  const rows = Math.max(1, Math.floor(height / stepY));
  const dots = [];

  for (let row = 0; row < rows; row++) {
    const cy = y + height - r - 1 - row * stepY;
    if (cy < y) break;
    const isPeak = row >= rows - 2;
    for (let col = 0; col < cols; col++) {
      // Taper outer columns near the top for the organic fintech dot-matrix silhouette
      if (cols >= 3 && row > rows * 0.72 && (col === 0 || col === cols - 1)) continue;
      const cx = x + col * stepX + stepX / 2;
      dots.push(
        <circle
          key={`${row}-${col}`}
          cx={cx}
          cy={cy}
          r={r}
          fill={fill}
          fillOpacity={isPeak ? 0.92 : 0.65}
        />
      );
    }
  }
  return <g>{dots}</g>;
}

export function EnterpriseChartTooltip({ active, payload, label, valuePrefix = '$' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#111827] text-white px-3.5 py-2.5 rounded-2xl shadow-xl border border-[#1F2937] text-xs space-y-1.5">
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
