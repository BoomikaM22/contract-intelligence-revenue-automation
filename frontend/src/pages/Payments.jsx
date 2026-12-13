import React, { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function Payments() {
  const { addToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [monitorRes, setMonitorRes] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments');
      setPayments(res.data.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const runMonitoring = async () => {
    const res = await api.post('/ai/agent-workflow', { workflow_type: 'payment_monitoring' });
    const summary = res.data.executions?.[0]?.output_summary || null;
    setMonitorRes(summary);
    addToast('PaymentMonitoringAgent scan finished.', 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment Monitoring & Ledger"
        subtitle="All payment records require explicit human approval; zero autonomous transactions"
        actions={
          <Button variant="primary" onClick={runMonitoring}>
            <Bot className="w-4 h-4" />
            Run Payment Monitoring Agent
          </Button>
        }
      />

      {monitorRes && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5 space-y-2.5 animate-fade-in">
          <div className="font-semibold text-[#92400E] text-[14px]">
            PaymentMonitoringAgent Scan: {monitorRes.open_invoices_scanned} open invoices •{' '}
            {monitorRes.newly_marked_overdue} newly overdue • Outstanding ${Number(monitorRes.total_outstanding_balance).toLocaleString()}
          </div>
          <p className="text-[12px] text-[#78350F]">{monitorRes.note}</p>
          {monitorRes.reminders_drafted_for_approval?.slice(0, 3).map((r) => (
            <div key={r.invoice_id} className="text-[12px] bg-[#FFFFFF] p-3 rounded-lg border border-[#FDE68A] text-[#334155]">
              <strong className="text-[#0F172A]">{r.invoice_number}</strong>: {r.draft_message}
            </div>
          ))}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-[#F1F5F9] rounded-lg animate-pulse" />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#64748B]">No payments recorded yet.</div>
          ) : (
            <table className="w-full text-[13px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-5 py-3">Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#475569]">{p.reference_number}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#176B5E]">{p.invoice_number}</td>
                    <td className="px-4 py-3.5 text-[#475569] tabular-nums">{p.payment_date}</td>
                    <td className="px-4 py-3.5 text-[#475569]">{p.payment_method}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#16A34A] tabular-nums">{p.currency} {Number(p.amount).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-[12px]">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-medium border ${
                        p.human_approved
                          ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                          : 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
                      }`}>
                        {p.human_approved ? 'Human Approved' : 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
