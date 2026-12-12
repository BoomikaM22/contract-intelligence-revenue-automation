import React from 'react';

const COLOR_MAP = {
  Paid: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Approved: 'bg-sky-100 text-sky-800 border-sky-200',
  Active: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  EXACT_MATCH: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  NONE: 'bg-slate-100 text-slate-600 border-slate-200',
  Sent: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'Partially Paid': 'bg-amber-100 text-amber-800 border-amber-200',
  'Pending Approval': 'bg-amber-100 text-amber-800 border-amber-200',
  'Expiring Soon': 'bg-amber-100 text-amber-800 border-amber-200',
  PARTIAL_MATCH: 'bg-amber-100 text-amber-800 border-amber-200',
  POTENTIAL_DUPLICATE: 'bg-amber-100 text-amber-800 border-amber-200',
  Overdue: 'bg-rose-100 text-rose-800 border-rose-200',
  Disputed: 'bg-rose-100 text-rose-800 border-rose-200',
  Expired: 'bg-rose-100 text-rose-800 border-rose-200',
  MISMATCH: 'bg-rose-100 text-rose-800 border-rose-200',
  MISSING_PO: 'bg-orange-100 text-orange-800 border-orange-200',
  CONFIRMED_DUPLICATE: 'bg-rose-100 text-rose-800 border-rose-200',
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ status }) {
  const cls = COLOR_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {status || 'N/A'}
    </span>
  );
}
