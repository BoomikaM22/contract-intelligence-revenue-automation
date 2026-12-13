import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CheckCircle, Download, FileCheck2, GitCompare, PackageCheck, XCircle } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Button, Card, CardHeader, INPUT_CLS } from '../components/ui';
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

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 w-80 bg-[#E2E8F0]/60 rounded-lg animate-pulse" />
        <div className="h-44 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl animate-pulse" />
      </div>
    );
  }
  if (!bundle?.invoice) return <div className="text-[13px] font-medium text-[#DC2626]">Invoice not found.</div>;

  const { invoice, purchase_order: po, contract, payments } = bundle;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link to="/invoices" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#176B5E] hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Invoices
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">{invoice.invoice_number}</h1>
            <StatusBadge status={invoice.status} />
            <StatusBadge status={invoice.po_match_status} />
            <StatusBadge status={invoice.duplicate_status} />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={handleRunAgent}>
            <Bot className="w-4 h-4" /> Run Validation Agent
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDownloadPdf}>
            <Download className="w-4 h-4 text-[#64748B]" /> Export PDF
          </Button>
          <Button variant="success" size="sm" onClick={() => handleDecision('approve')}>
            <CheckCircle className="w-4 h-4" /> Approve
          </Button>
          <Button variant="danger" size="sm" onClick={() => handleDecision('reject')}>
            <XCircle className="w-4 h-4" /> Dispute
          </Button>
        </div>
      </div>

      {/* Interactive 3-Way Match Visualizer */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
          <h2 className="font-semibold text-[#0F172A] flex items-center gap-2 text-[15px]">
            <GitCompare className="w-4 h-4 text-[#176B5E]" /> 3-Way Reconciliation: Contract ↔ Purchase Order ↔ Invoice
          </h2>
          <StatusBadge status={invoice.po_match_status} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[12px]">
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
            <div className="font-semibold text-[#0F172A] flex items-center gap-1.5 text-[13px] pb-1">
              <FileCheck2 className="w-4 h-4 text-[#176B5E]" /> Linked Contract
            </div>
            {contract ? (
              <>
                <Link to={`/contracts/${contract.id}`} className="text-[#176B5E] font-semibold hover:underline block">
                  {contract.contract_number}
                </Link>
                <div className="text-[#475569]">Status: <strong className="text-[#0F172A]">{contract.status}</strong></div>
                <div className="text-[#475569]">Payment Terms: {contract.payment_terms}</div>
                <div className="text-[#475569] tabular-nums">Contract Value: {contract.currency} {Number(contract.contract_value || 0).toLocaleString()}</div>
              </>
            ) : (
              <div className="text-[#64748B]">No contract linked</div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5">
            <div className="font-semibold text-[#0F172A] flex items-center gap-1.5 text-[13px] pb-1">
              <PackageCheck className="w-4 h-4 text-[#176B5E]" /> Linked Purchase Order
            </div>
            {po ? (
              <>
                <div className="font-semibold text-[#0F172A]">{po.po_number}</div>
                <div className="text-[#475569]">Vendor: {po.vendor_name}</div>
                <div className="text-[#475569] tabular-nums">PO Tax Rate: {(Number(po.tax_rate) * 100).toFixed(1)}%</div>
                <div className="text-[#475569] tabular-nums">PO Total: <strong className="text-[#0F172A]">{po.currency} {Number(po.total_amount).toLocaleString()}</strong></div>
              </>
            ) : (
              <div className="text-[#D97706] font-medium">Missing Purchase Order</div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#E5F4F1]/60 border border-[#BBE2DA] space-y-1.5">
            <div className="font-semibold text-[#114B43] text-[13px] pb-1">Submitted Invoice</div>
            <div className="font-semibold text-[#176B5E]">{invoice.invoice_number}</div>
            <div className="text-[#334155]">Terms: {invoice.payment_terms} • Tax: {(Number(invoice.tax_rate) * 100).toFixed(1)}%</div>
            <div className="text-[#334155] tabular-nums">Total: <strong className="text-[#0F172A]">{invoice.currency} {Number(invoice.total_amount).toLocaleString()}</strong></div>
            <div className="text-[#334155] tabular-nums">Balance Due: <strong className="text-[#DC2626]">{invoice.currency} {Number(invoice.balance_due).toLocaleString()}</strong></div>
          </div>
        </div>
      </Card>

      {/* Discrepancies */}
      {invoice.po_discrepancies?.length > 0 && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 space-y-1.5">
          <h2 className="font-semibold text-[#92400E] text-[14px]">PO Matching Discrepancies</h2>
          {invoice.po_discrepancies.map((d, idx) => (
            <div key={idx} className="text-[12px] text-[#78350F]">
              • [{d.severity.toUpperCase()}] {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Line Items */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Description</th>
                <th className="px-4 py-3 text-right">Quantity</th>
                <th className="px-4 py-3 text-right">Unit Price</th>
                <th className="px-5 py-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(invoice.items || []).map((it, idx) => (
                <tr key={idx} className="hover:bg-[#F8FAFC] transition-colors">
                  <td className="px-5 py-3.5 font-medium text-[#0F172A]">{it.description}</td>
                  <td className="px-4 py-3.5 text-right text-[#475569] tabular-nums">{it.quantity}</td>
                  <td className="px-4 py-3.5 text-right text-[#475569] tabular-nums">${Number(it.unit_price).toLocaleString()}</td>
                  <td className="px-5 py-3.5 text-right font-semibold text-[#0F172A] tabular-nums">${Number(it.line_total).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Payment History & Record Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title={`Recorded Payments (${payments.length})`} />
          <div className="p-5">
            {payments.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No payments recorded for this invoice yet.</p>
            ) : (
              <div className="space-y-2.5">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[12px]">
                    <div>
                      <div className="font-semibold text-[#0F172A]">{p.reference_number}</div>
                      <div className="text-[#475569]">{p.payment_date} • {p.payment_method}</div>
                    </div>
                    <div className="font-bold text-[#16A34A] tabular-nums">{p.currency} {Number(p.amount).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {invoice.balance_due > 0 && invoice.status !== 'Disputed' && invoice.status !== 'Draft' && (
          <Card>
            <CardHeader title="Record Payment (Human-Approved Ledger Entry)" />
            <form onSubmit={handleRecordPayment} className="p-5 space-y-3.5">
              <input
                type="number"
                step="0.01"
                max={invoice.balance_due}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className={INPUT_CLS}
                required
              />
              <label className="flex items-start gap-2 text-[12px] text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={humanApproved}
                  onChange={(e) => setHumanApproved(e.target.checked)}
                  className="mt-0.5 rounded border-[#CBD5E1] text-[#176B5E] focus:ring-[#176B5E]"
                />
                <span>I confirm human authorization to record this payment (no external bank transfer is executed).</span>
              </label>
              <Button type="submit" variant="success">
                Record Payment
              </Button>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
