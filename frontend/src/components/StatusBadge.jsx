import React from 'react';

const STYLE_MAP = {
  Paid: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  Approved: { pill: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' },
  Active: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  Open: { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  EXACT_MATCH: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  NONE: { pill: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  Sent: { pill: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500' },
  'Partially Paid': { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  'Pending Approval': { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  'Expiring Soon': { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  PARTIAL_MATCH: { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  POTENTIAL_DUPLICATE: { pill: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  Overdue: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  Disputed: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  Expired: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  MISMATCH: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  MISSING_PO: { pill: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  CONFIRMED_DUPLICATE: { pill: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  Draft: { pill: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' },
};

export default function StatusBadge({ status }) {
  const st = STYLE_MAP[status] || { pill: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${st.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
      {status || 'N/A'}
    </span>
  );
}
