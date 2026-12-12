import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CheckCircle, Download, FileCheck2, GitCompare, PackageCheck, XCircle } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';

export default function InvoiceDetails() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payAmount, setPayAmount] = useState('');
  const [humanApproved, setHumanApproved] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/invoices/${id}/three-way-match`);
      setBundle(res.data);
      setPayAmount(String(res.data.invoice.balance_due || 0));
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
    setBundle((prev) => ({ ...prev, invoice: res.data }));
    addToast(`Invoice marked ${res.data.status}.`, decision === 'approve' ? 'success' : 'warning');
  };

  const handleRunAgent = async () => {
    await api.post('/ai/process-invoice', { invoice_id: id });
    await load();
    addToast('InvoiceProcessingAgent re-validated PO match, duplicates & IsolationForest anomalies.', 'info');
  };

  const handleDownloadPdf = async () => {
    const res = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bundle.invoice.invoice_number}.pdf`;
    a.click();
    window.URL.revokeObjectURL(url);
    addToast('Invoice PDF downloaded.', 'info');
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!humanApproved) {
      addToast('Confirm human approval checkbox before recording payment.', 'warning');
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
      addToast('Payment recorded in MongoDB and SQL ledger.', 'success');
    } catch (err) {
      addToast(err.response?.data?.detail || 'Payment recording failed', 'error');
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading invoice reconciliation...</div>;
  if (!bundle?.invoice) return <div className="text-sm text-rose-600">Invoice not found.</div>;

  const { invoice, purchase_order: po, contract, payments } = bundle;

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
          <button onClick={handleRunAgent} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium shadow-sm">
            <Bot className="w-4 h-4" /> Run Validation Agent
          </button>
          <button onClick={handleDownloadPdf} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-medium">
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button onClick={() => handleDecision('approve')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium">
            <CheckCircle className="w-4 h-4" /> Approve
          </button>
          <button onClick={() => handleDecision('reject')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium">
            <XCircle className="w-4 h-4" /> Dispute
          </button>
        </div>
      </div>

      {/* Interactive 3-Way Match Visualizer */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2 text-sm">
            <GitCompare className="w-4 h-4 text-indigo-600" /> 3-Way Reconciliation: Contract ↔ Purchase Order ↔ Invoice
          </h2>
          <StatusBadge status={invoice.po_match_status} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <FileCheck2 className="w-3.5 h-3.5 text-indigo-600" /> Linked Contract
            </div>
            {contract ? (
              <>
                <Link to={`/contracts/${contract.id}`} className="text-indigo-700 font-semibold hover:underline block">
                  {contract.contract_number}
                </Link>
                <div>Status: <strong>{contract.status}</strong></div>
                <div>Payment Terms: {contract.payment_terms}</div>
                <div>Contract Value: {contract.currency} {Number(contract.contract_value || 0).toLocaleString()}</div>
              </>
            ) : (
              <div className="text-slate-500">No contract linked</div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <PackageCheck className="w-3.5 h-3.5 text-sky-600" /> Linked Purchase Order
            </div>
            {po ? (
              <>
                <div className="font-semibold text-slate-800">{po.po_number}</div>
                <div>Vendor: {po.vendor_name}</div>
                <div>PO Tax Rate: {(Number(po.tax_rate) * 100).toFixed(1)}%</div>
                <div>PO Total: <strong>{po.currency} {Number(po.total_amount).toLocaleString()}</strong></div>
              </>
            ) : (
              <div className="text-orange-700 font-medium">Missing Purchase Order</div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-1">
            <div className="font-semibold text-indigo-950">Submitted Invoice</div>
            <div className="font-semibold text-indigo-700">{invoice.invoice_number}</div>
            <div>Terms: {invoice.payment_terms} • Tax: {(Number(invoice.tax_rate) * 100).toFixed(1)}%</div>
            <div>Total: <strong>{invoice.currency} {Number(invoice.total_amount).toLocaleString()}</strong></div>
            <div>Balance Due: <strong className="text-rose-700">{invoice.currency} {Number(invoice.balance_due).toLocaleString()}</strong></div>
          </div>
        </div>
      </div>

      {/* Discrepancies */}
      {invoice.po_discrepancies?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <h2 className="font-semibold text-amber-900 text-sm">PO Matching Discrepancies</h2>
          {invoice.po_discrepancies.map((d, idx) => (
            <div key={idx} className="text-xs text-amber-800">
              • [{d.severity.toUpperCase()}] {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Line Items */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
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

      {/* Payment History & Record Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <h2 className="font-semibold text-slate-900 text-sm">Recorded Payments ({payments.length})</h2>
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No payments recorded for this invoice yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{p.reference_number}</div>
                    <div className="text-slate-600">{p.payment_date} • {p.payment_method}</div>
                  </div>
                  <div className="font-bold text-emerald-700">{p.currency} {Number(p.amount).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {invoice.balance_due > 0 && invoice.status !== 'Disputed' && invoice.status !== 'Draft' && (
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
            <h2 className="font-semibold text-slate-900 text-sm">Record Payment (Human-Approved Ledger Entry)</h2>
            <div className="space-y-3">
              <input
                type="number"
                step="0.01"
                max={invoice.balance_due}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
                required
              />
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={humanApproved}
                  onChange={(e) => setHumanApproved(e.target.checked)}
                  className="mt-0.5"
                />
                <span>I confirm human authorization to record this payment (no external bank transfer is executed).</span>
              </label>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium">
                Record Payment
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
