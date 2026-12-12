import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoice Management ({total})</h1>
          <p className="text-sm text-slate-500">Automated PO matching, duplicate/anomaly screening &amp; human approval workflow</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Create Invoice Draft
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadInvoices()}
            placeholder="Search invoice #, vendor, customer, PO #..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {['Draft', 'Pending Approval', 'Approved', 'Sent', 'Partially Paid', 'Paid', 'Overdue', 'Disputed'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={discrepancyOnly}
            onChange={(e) => setDiscrepancyOnly(e.target.checked)}
          />
          Discrepancies &amp; Duplicates Only
        </label>
        <button onClick={loadInvoices} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium">
          Filter
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No invoices match the current filter.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Vendor / Customer</th>
                <th className="px-4 py-3">Total / Balance</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">PO Match</th>
                <th className="px-4 py-3">Duplicate</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-indigo-700">
                    <Link to={`/invoices/${inv.id}`}>{inv.invoice_number}</Link>
                    <div className="text-xs text-slate-500">{inv.po_number || 'No PO'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{inv.vendor_name}</div>
                    <div className="text-xs text-slate-500">{inv.customer_name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">${Number(inv.total_amount).toLocaleString()}</div>
                    <div className="text-xs text-slate-500">Bal: ${Number(inv.balance_due).toLocaleString()}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{inv.due_date}</td>
                  <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={inv.po_match_status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={inv.duplicate_status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/invoices/${inv.id}`} className="text-indigo-600 hover:underline text-xs font-medium">
                      Open →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-slate-900">Create Multi-Line Invoice Draft</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Vendor Name"
                  value={form.vendor_name}
                  onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="PO Number (optional)"
                  value={form.po_number}
                  onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="date"
                  value={form.issue_date}
                  onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600 uppercase">Line Items</span>
                  <button type="button" onClick={addItem} className="text-xs font-medium text-indigo-600 hover:underline">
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
                      className="col-span-6 px-3 py-2 border rounded-xl text-sm"
                      required
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={it.quantity}
                      onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                      className="col-span-2 px-3 py-2 border rounded-xl text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Price"
                      value={it.unit_price}
                      onChange={(e) => updateItem(idx, 'unit_price', e.target.value)}
                      className="col-span-3 px-3 py-2 border rounded-xl text-sm"
                    />
                    <button type="button" onClick={() => removeItem(idx)} className="col-span-1 text-rose-500 hover:text-rose-700 flex justify-center">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600">Tax Rate:</span>
                  <input
                    type="number"
                    step="0.01"
                    value={form.tax_rate}
                    onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                    className="w-20 px-2.5 py-1 border rounded-lg text-sm bg-white"
                  />
                </div>
                <div className="text-right text-xs space-y-0.5">
                  <div>Subtotal: <strong>${previewSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                  <div>Tax: <strong>${previewTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div>
                  <div className="text-sm text-indigo-700 font-bold">Total: ${previewTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                  Create &amp; Validate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
