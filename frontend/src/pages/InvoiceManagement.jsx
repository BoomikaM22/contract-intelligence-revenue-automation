import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function InvoiceManagement() {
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
    description: 'Enterprise SaaS Subscription',
    quantity: 1,
    unit_price: 2500,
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

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/invoices', {
      vendor_name: form.vendor_name,
      customer_name: form.customer_name,
      po_number: form.po_number || null,
      issue_date: form.issue_date,
      due_date: form.due_date,
      tax_rate: Number(form.tax_rate),
      items: [
        {
          description: form.description,
          quantity: Number(form.quantity),
          unit_price: Number(form.unit_price),
        },
      ],
      status: 'Pending Approval',
    });
    setShowCreate(false);
    loadInvoices();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoice Management ({total})</h1>
          <p className="text-sm text-slate-500">Automated PO matching, duplicate/anomaly screening &amp; human approval workflow</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Create Invoice Draft
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadInvoices()}
            placeholder="Search invoice #, vendor, customer, PO #..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
        <button onClick={loadInvoices} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          Filter
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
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
                <tr key={inv.id} className="hover:bg-slate-50">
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
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Create Invoice Draft</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Vendor Name"
                  value={form.vendor_name}
                  onChange={(e) => setForm({ ...form, vendor_name: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Customer Name"
                  value={form.customer_name}
                  onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="PO Number (optional, e.g. PO-2026-0001)"
                value={form.po_number}
                onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.issue_date}
                  onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Line Item Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Unit Price"
                  value={form.unit_price}
                  onChange={(e) => setForm({ ...form, unit_price: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Tax Rate"
                  value={form.tax_rate}
                  onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">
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
