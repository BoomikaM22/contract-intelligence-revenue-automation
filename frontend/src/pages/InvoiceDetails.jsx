import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CheckCircle, Download, XCircle } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function InvoiceDetails() {
  const { id } = useParams();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [humanApproved, setHumanApproved] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/invoices/${id}`);
      setInvoice(res.data);
      setPayAmount(String(res.data.balance_due || 0));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleDecision = async (decision) => {
    const res = await api.post(`/invoices/${id}/approve`, {
      decision,
      comment: `Human ${decision} via Invoice Details`,
    });
    setInvoice(res.data);
    setMessage(`Invoice marked ${res.data.status}.`);
  };

  const handleRunAgent = async () => {
    await api.post('/ai/process-invoice', { invoice_id: id });
    await load();
    setMessage('InvoiceProcessingAgent re-validated PO matching, duplicates, and IsolationForest anomalies.');
  };

  const handleDownloadPdf = async () => {
    const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoice_number}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!humanApproved) {
      setMessage('Please confirm human approval checkbox before recording payment.');
      return;
    }
    try {
      await api.post('/payments', {
        invoice_id: id,
        amount: Number(payAmount),
        payment_method: 'ACH',
        human_approved: true,
      });
      setHumanApproved(false);
      await load();
      setMessage('Payment recorded in MongoDB and relational SQL ledger.');
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Payment recording failed');
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading invoice...</div>;
  if (!invoice) return <div className="text-sm text-rose-600">Invoice not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link to="/invoices" className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Invoices
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{invoice.invoice_number}</h1>
            <StatusBadge status={invoice.status} />
            <StatusBadge status={invoice.po_match_status} />
            <StatusBadge status={invoice.duplicate_status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRunAgent}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium"
          >
            <Bot className="w-4 h-4" /> Run Validation Agent
          </button>
          <button
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button
            onClick={() => handleDecision('approve')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-medium"
          >
            <CheckCircle className="w-4 h-4" /> Approve
          </button>
          <button
            onClick={() => handleDecision('reject')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-medium"
          >
            <XCircle className="w-4 h-4" /> Dispute
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-sm text-indigo-900">
          {message}
        </div>
      )}

      {/* Discrepancies */}
      {invoice.po_discrepancies?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <h2 className="font-semibold text-amber-900 text-sm">PO Matching Discrepancies</h2>
          {invoice.po_discrepancies.map((d, idx) => (
            <div key={idx} className="text-xs text-amber-800">
              • [{d.severity.toUpperCase()}] {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
          <div className="font-semibold text-slate-900">Parties &amp; References</div>
          <div>Vendor: {invoice.vendor_name}</div>
          <div>Customer: {invoice.customer_name}</div>
          <div>PO Number: {invoice.po_number || 'None'}</div>
          <div>Terms: {invoice.payment_terms}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
          <div className="font-semibold text-slate-900">Dates &amp; Screening</div>
          <div>Issue Date: {invoice.issue_date}</div>
          <div>Due Date: {invoice.due_date}</div>
          <div>Duplicate Check: {invoice.duplicate_status}</div>
          <div>Anomaly Flagged: {invoice.anomaly_flagged ? 'Yes (IsolationForest)' : 'No'}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
          <div className="font-semibold text-slate-900">Backend Totals ({invoice.currency})</div>
          <div>Subtotal: ${Number(invoice.subtotal).toLocaleString()}</div>
          <div>Tax ({(Number(invoice.tax_rate) * 100).toFixed(1)}%): ${Number(invoice.tax_amount).toLocaleString()}</div>
          <div className="font-bold text-slate-900">Total: ${Number(invoice.total_amount).toLocaleString()}</div>
          <div className="font-semibold text-indigo-700">Balance Due: ${Number(invoice.balance_due).toLocaleString()}</div>
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Quantity</th>
              <th className="px-4 py-3 text-right">Unit Price</th>
              <th className="px-4 py-3 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(invoice.items || []).map((it, idx) => (
              <tr key={idx}>
                <td className="px-4 py-3 font-medium">{it.description}</td>
                <td className="px-4 py-3 text-right">{it.quantity}</td>
                <td className="px-4 py-3 text-right">${Number(it.unit_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-semibold">${Number(it.line_total).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Record Payment (Human Approval Required) */}
      {invoice.balance_due > 0 && invoice.status !== 'Disputed' && invoice.status !== 'Draft' && (
        <form onSubmit={handleRecordPayment} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <h2 className="font-semibold text-slate-900">Record Payment (Human-Approved Ledger Entry)</h2>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              step="0.01"
              max={invoice.balance_due}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="px-3 py-2 border rounded-lg text-sm w-44"
              required
            />
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={humanApproved}
                onChange={(e) => setHumanApproved(e.target.checked)}
              />
              I confirm human authorization to record this payment (no external bank transfer is executed).
            </label>
            <button type="submit" className="ml-auto px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">
              Record Payment
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
