import React, { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function PurchaseOrders() {
  const [pos, setPos] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    po_number: '',
    vendor_name: '',
    customer_name: '',
    issue_date: '2026-12-01',
    description: 'Enterprise Software Seats',
    quantity: 5,
    unit_price: 500,
    tax_rate: 0.08,
  });

  const loadPOs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/purchase-orders', { params: { search: search || undefined, limit: 50 } });
      setPos(res.data.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPOs();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/purchase-orders', {
      po_number: form.po_number || undefined,
      vendor_name: form.vendor_name,
      customer_name: form.customer_name,
      issue_date: form.issue_date,
      tax_rate: Number(form.tax_rate),
      items: [
        {
          description: form.description,
          quantity: Number(form.quantity),
          unit_price: Number(form.unit_price),
        },
      ],
    });
    setShowModal(false);
    loadPOs();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchase Orders</h1>
          <p className="text-sm text-slate-500">Baseline commitments used for 3-way invoice validation</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Create PO
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPOs()}
            placeholder="Search PO number, vendor, or customer..."
            className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
          />
        </div>
        <button onClick={loadPOs} className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium">
          Search
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading purchase orders...</div>
        ) : pos.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No purchase orders found.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">PO #</th>
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Issue Date</th>
                <th className="px-4 py-3">Total Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pos.map((po) => (
                <tr key={po.id}>
                  <td className="px-4 py-3 font-medium text-indigo-700">{po.po_number}</td>
                  <td className="px-4 py-3">{po.vendor_name}</td>
                  <td className="px-4 py-3">{po.customer_name}</td>
                  <td className="px-4 py-3">{po.issue_date}</td>
                  <td className="px-4 py-3 font-semibold">{po.currency} {Number(po.total_amount).toLocaleString()}</td>
                  <td className="px-4 py-3"><StatusBadge status={po.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Create Purchase Order</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                placeholder="PO Number (auto-generated if blank)"
                value={form.po_number}
                onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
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
                placeholder="Line Item Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="px-3 py-2 border rounded-lg text-sm" />
                <input type="number" step="0.01" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} className="px-3 py-2 border rounded-lg text-sm" />
                <input type="number" step="0.01" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-lg border text-sm">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium">Create PO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
