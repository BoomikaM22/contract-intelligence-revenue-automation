import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Button, Card, INPUT_CLS, PageHeader, SELECT_CLS } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function InvoiceManagement() {
  const { addToast } = useToast();
  const [invoices, setInvoices] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [discrepancyOnly, setDiscrepancyOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    vendor_name: '',
    customer_name: '',
    po_number: '',
    issue_date: '2026-12-01',
    due_date: '2026-12-31',
    tax_rate: 0.08,
    items: [{ description: 'Enterprise SaaS Subscription', quantity: 1, unit_price: 2500 }],
  });

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const params = { limit: 50, discrepancy_only: discrepancyOnly };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/invoices', { params });
      setInvoices(res.data.items || []);
      setTotal(res.data.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, [statusFilter, discrepancyOnly]);

  const addItem = () => {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, unit_price: 0 }],
    }));
  };

  const removeItem = (idx) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== idx) : prev.items,
    }));
  };

  const updateItem = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, [key]: val } : it)),
    }));
  };

  const previewSubtotal = form.items.reduce(
    (acc, it) => acc + Number(it.quantity || 0) * Number(it.unit_price || 0),
    0
  );
  const previewTax = previewSubtotal * Number(form.tax_rate || 0);
  const previewTotal = previewSubtotal + previewTax;

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await api.post('/invoices', {
      vendor_name: form.vendor_name,
      customer_name: form.customer_name,
      po_number: form.po_number || null,
      issue_date: form.issue_date,
      due_date: form.due_date,
      tax_rate: Number(form.tax_rate),
      items: form.items.map((it) => ({
        description: it.description,
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
      })),
      status: 'Pending Approval',
    });
    addToast(`Invoice ${res.data.invoice_number} created (PO: ${res.data.po_match_status}).`, 'success');
    setShowCreate(false);
    loadInvoices();
  };

  const exportCsv = () => {
    if (!invoices.length) return;
    const headers = ['invoice_number', 'vendor_name', 'customer_name', 'po_number', 'total_amount', 'balance_due', 'due_date', 'status', 'po_match_status', 'duplicate_status'];
    const rows = invoices.map((inv) => headers.map((h) => `"${String(inv[h] ?? '').replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'invoices_export.csv';
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Exported ${invoices.length} invoices to CSV.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Invoice Management (${total})`}
        subtitle="Automated PO matching, duplicate/anomaly screening & human approval workflow"
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="w-4 h-4 text-[#64748B]" /> Export CSV
            </Button>
            <Button variant="primary" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4" />
              Create Invoice Draft
            </Button>
          </>
        }
      />

      <Card className="p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadInvoices()}
            placeholder="Search invoice #, vendor, customer, PO #..."
            className={`${INPUT_CLS} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={SELECT_CLS}
        >
          <option value="">All Statuses</option>
          {['Draft', 'Pending Approval', 'Approved', 'Sent', 'Partially Paid', 'Paid', 'Overdue', 'Disputed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-[13px] text-[#334155] cursor-pointer px-1">
          <input
            type="checkbox"
            checked={discrepancyOnly}
            onChange={(e) => setDiscrepancyOnly(e.target.checked)}
            className="rounded border-[#CBD5E1] text-[#176B5E] focus:ring-[#176B5E]"
          />
          Discrepancies &amp; Duplicates Only
        </label>
        <Button variant="navy" onClick={loadInvoices}>
          Filter
        </Button>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-[#F1F5F9] rounded-lg animate-pulse" />
              ))}
            </div>
          ) : invoices.length === 0 ? (
            <div className="p-12 text-center text-[13px] text-[#64748B]">No invoices match the current filter.</div>
          ) : (
            <table className="w-full text-[13px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Invoice #</th>
                  <th className="px-4 py-3">Vendor / Customer</th>
                  <th className="px-4 py-3">Total / Balance</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">PO Match</th>
                  <th className="px-4 py-3">Duplicate</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#176B5E]">
                      <Link to={`/invoices/${inv.id}`} className="hover:underline font-semibold">
                        {inv.invoice_number}
                      </Link>
                      <div className="text-[12px] font-normal text-[#64748B] mt-0.5">{inv.po_number || 'No PO'}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#0F172A]">{inv.vendor_name}</div>
                      <div className="text-[12px] text-[#64748B]">{inv.customer_name}</div>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">
                      <div className="font-semibold text-[#0F172A]">${Number(inv.total_amount).toLocaleString()}</div>
                      <div className="text-[12px] text-[#64748B]">Bal: ${Number(inv.balance_due).toLocaleString()}</div>
                    </td>
                    <td className="px-4 py-3.5 text-[#475569] tabular-nums">{inv.due_date}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={inv.po_match_status} /></td>
                    <td className="px-4 py-3.5"><StatusBadge status={inv.duplicate_status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/invoices/${inv.id}`} className="text-[#176B5E] hover:text-[#11554A] text-[12px] font-medium">
                        Open →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {showCreate && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#FFFFFF] rounded-xl max-w-2xl w-full p-6 space-y-4 shadow-2xl border border-[#E2E8F0] max-h-[90vh] overflow-y-auto animate-modal-pop">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-[16px] font-semibold text-[#0F172A]">Create Multi-Line Invoice Draft</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Vendor Name"
                  value={form.vendor_name}
                  onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="PO Number (optional)"
                  value={form.po_number}
                  onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                  className={INPUT_CLS}
                />
                <input
                  type="date"
                  value={form.issue_date}
                  onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                  className={INPUT_CLS}
                />
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">Line Items</span>
                  <button type="button" onClick={addItem} className="text-[12px] font-medium text-[#176B5E] hover:underline">
                    + Add Line Item
                  </button>
                </div>
                {form.items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Description"
                      value={it.description}
                      onChange={(e) => updateItem(idx, 'description', e.target.value)}
                      className={`${INPUT_CLS} col-span-6`}
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={it.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      className={`${INPUT_CLS} col-span-2`}
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Price"
                      value={it.unit_price}
                      onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                      className={`${INPUT_CLS} col-span-3`}
                    />
                    <button type="button" onClick={() => removeItem(idx)} className="col-span-1 text-[#DC2626] hover:text-[#B91C1C] flex justify-center">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 bg-[#F8FAFC] p-3.5 rounded-lg border border-[#E2E8F0] text-[13px]">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-[#64748B]">Tax Rate:</span>
                  <input
                    type="number"
                    step="0.01"
                    value={form.tax_rate}
                    onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                    className="w-20 h-8 px-2.5 border border-[#E2E8F0] rounded-lg text-[13px] bg-[#FFFFFF]"
                  />
                </div>
                <div className="text-right text-[12px] space-y-0.5 text-[#475569] tabular-nums">
                  <div>Subtotal: <strong className="text-[#0F172A]">${previewSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                  <div>Tax: <strong className="text-[#0F172A]">${previewTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                  <div className="text-[14px] text-[#176B5E] font-bold">Total: ${previewTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="secondary" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create &amp; Validate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
