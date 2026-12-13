import React from 'react';

const STYLE_MAP = {
  Paid: { pill: 'bg-[#E5F4F1] text-[#176B5E] border-[#BBE2DA]', dot: 'bg-[#176B5E]' },
  Approved: { pill: 'bg-[#E5F4F1] text-[#176B5E] border-[#BBE2DA]', dot: 'bg-[#176B5E]' },
  Active: { pill: 'bg-[#E5F4F1] text-[#176B5E] border-[#BBE2DA]', dot: 'bg-[#176B5E]' },
  Open: { pill: 'bg-[#EFF6F5] text-[#0F766E] border-[#CCE6E2]', dot: 'bg-[#0F766E]' },
  EXACT_MATCH: { pill: 'bg-[#E5F4F1] text-[#176B5E] border-[#BBE2DA]', dot: 'bg-[#176B5E]' },
  NONE: { pill: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]', dot: 'bg-[#9CA3AF]' },
  Sent: { pill: 'bg-[#EFF6F5] text-[#0F766E] border-[#CCE6E2]', dot: 'bg-[#0F766E]' },
  'Partially Paid': { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  'Pending Approval': { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  'Expiring Soon': { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  PARTIAL_MATCH: { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  POTENTIAL_DUPLICATE: { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  Overdue: { pill: 'bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]', dot: 'bg-[#E11D48]' },
  Disputed: { pill: 'bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]', dot: 'bg-[#E11D48]' },
  Expired: { pill: 'bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]', dot: 'bg-[#E11D48]' },
  MISMATCH: { pill: 'bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]', dot: 'bg-[#E11D48]' },
  MISSING_PO: { pill: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]', dot: 'bg-[#D97706]' },
  CONFIRMED_DUPLICATE: { pill: 'bg-[#FFE4E6] text-[#E11D48] border-[#FECDD3]', dot: 'bg-[#E11D48]' },
  Draft: { pill: 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]', dot: 'bg-[#9CA3AF]' },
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
