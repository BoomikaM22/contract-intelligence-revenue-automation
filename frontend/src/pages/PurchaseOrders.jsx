import React, { useEffect, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Button, Card, INPUT_CLS, PageHeader } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function PurchaseOrders() {
  const { addToast } = useToast();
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
    const res = await api.post('/purchase-orders', {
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
    addToast(`Purchase Order ${res.data.po_number} created.`, 'success');
    setShowModal(false);
    loadPOs();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Orders"
        subtitle="Baseline commitments used for 3-way invoice validation"
        actions={
          <Button variant="primary" onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4" /> Create PO
          </Button>
        }
      />

      <Card className="p-4 flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadPOs()}
            placeholder="Search PO number, vendor, or customer..."
            className={`${INPUT_CLS} pl-9`}
          />
        </div>
        <Button variant="navy" onClick={loadPOs}>
          Search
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
          ) : pos.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#64748B]">No purchase orders found.</div>
          ) : (
            <table className="w-full text-[13px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">PO #</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Issue Date</th>
                  <th className="px-4 py-3">Total Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {pos.map((po) => (
                  <tr key={po.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-[#176B5E]">{po.po_number}</td>
                    <td className="px-4 py-3.5 font-medium text-[#0F172A]">{po.vendor_name}</td>
                    <td className="px-4 py-3.5 text-[#475569]">{po.customer_name}</td>
                    <td className="px-4 py-3.5 text-[#475569] tabular-nums">{po.issue_date}</td>
                    <td className="px-4 py-3.5 font-semibold text-[#0F172A] tabular-nums">{po.currency} {Number(po.total_amount).toLocaleString()}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={po.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {showModal && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#FFFFFF] rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-pop">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-[16px] font-semibold text-[#0F172A]">Create Purchase Order</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                placeholder="PO Number (auto-generated if blank)"
                value={form.po_number}
                onChange={(e) => setForm({ ...form, po_number: e.target.value })}
                className={INPUT_CLS}
              />
              <div className="grid grid-cols-2 gap-3">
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
              <input
                type="text"
                placeholder="Line Item Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className={INPUT_CLS}
                required
              />
              <div className="grid grid-cols-3 gap-3">
                <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className={INPUT_CLS} />
                <input type="number" step="0.01" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} className={INPUT_CLS} />
                <input type="number" step="0.01" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className={INPUT_CLS} />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create PO</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
