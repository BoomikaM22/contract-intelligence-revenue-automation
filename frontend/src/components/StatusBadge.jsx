import React from 'react';

const STYLE_MAP = {
  Paid: { pill: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]', dot: 'bg-[#16A34A]' },
  Approved: { pill: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]', dot: 'bg-[#2563EB]' },
  Active: { pill: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]', dot: 'bg-[#16A34A]' },
  Open: { pill: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]', dot: 'bg-[#2563EB]' },
  EXACT_MATCH: { pill: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]', dot: 'bg-[#16A34A]' },
  NONE: { pill: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]', dot: 'bg-[#94A3B8]' },
  Sent: { pill: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]', dot: 'bg-[#2563EB]' },
  'Partially Paid': { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  'Pending Approval': { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  'Expiring Soon': { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  PARTIAL_MATCH: { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  POTENTIAL_DUPLICATE: { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  Overdue: { pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#DC2626]' },
  Disputed: { pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#DC2626]' },
  Expired: { pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#DC2626]' },
  MISMATCH: { pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#DC2626]' },
  MISSING_PO: { pill: 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  CONFIRMED_DUPLICATE: { pill: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]', dot: 'bg-[#DC2626]' },
  Draft: { pill: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]', dot: 'bg-[#94A3B8]' },
};

export default function StatusBadge({ status }) {
  const st = STYLE_MAP[status] || { pill: 'bg-[#F1F5F9] text-[#64748B] border-[#E2E8F0]', dot: 'bg-[#94A3B8]' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${st.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
      {status || 'N/A'}
    </span>
  );
}
