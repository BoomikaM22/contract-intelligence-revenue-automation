import React, { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import api from '../services/api';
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
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment Monitoring &amp; Ledger</h1>
          <p className="text-sm text-slate-500">All payment records require explicit human approval; zero autonomous transactions</p>
        </div>
        <button
          onClick={runMonitoring}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm transition"
        >
          <Bot className="w-4 h-4" />
          Run Payment Monitoring Agent
        </button>
      </div>

      {monitorRes && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-2 animate-fade-in">
          <div className="font-semibold text-amber-900 text-sm">
            PaymentMonitoringAgent Scan: {monitorRes.open_invoices_scanned} open invoices •{' '}
            {monitorRes.newly_marked_overdue} newly overdue • Outstanding ${Number(monitorRes.total_outstanding_balance).toLocaleString()}
          </div>
          <p className="text-xs text-amber-800">{monitorRes.note}</p>
          {monitorRes.reminders_drafted_for_approval?.slice(0, 3).map((r) => (
            <div key={r.invoice_id} className="text-xs bg-white p-3 rounded-xl border border-amber-200">
              <strong>{r.invoice_number}</strong>: {r.draft_message}
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading payments...</div>
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No payments recorded yet.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-slate-700">{p.reference_number}</td>
                  <td className="px-4 py-3 font-medium text-indigo-700">{p.invoice_number}</td>
                  <td className="px-4 py-3">{p.payment_date}</td>
                  <td className="px-4 py-3">{p.payment_method}</td>
                  <td className="px-4 py-3 font-semibold text-emerald-700 tabular-nums">{p.currency} {Number(p.amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-xs text-emerald-700 font-medium">{p.human_approved ? 'Human Approved' : 'Pending'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
