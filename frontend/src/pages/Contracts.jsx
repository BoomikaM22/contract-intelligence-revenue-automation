import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, Plus, Search, X } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Button, Card, INPUT_CLS, PageHeader, SELECT_CLS } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function Contracts() {
  const { addToast } = useToast();
  const [contracts, setContracts] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCuadDrawer, setShowCuadDrawer] = useState(false);
  const [cuadCatalog, setCuadCatalog] = useState(null);
  const [form, setForm] = useState({
    title: '',
    vendor_name: '',
    customer_name: '',
    effective_date: '2026-01-01',
    expiry_date: '2027-01-01',
    contract_value: 50000,
    payment_terms: 'Net 30',
    billing_frequency: 'Monthly',
  });

  const loadContracts = async () => {
    setLoading(true);
    try {
      const params = { limit: 50 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/contracts', { params });
      setContracts(res.data.items || []);
      setTotal(res.data.total || 0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContracts();
  }, [statusFilter]);

  const openCuadCatalog = async () => {
    setShowCuadDrawer(true);
    if (!cuadCatalog) {
      const res = await api.get('/contracts/cuad-catalog');
      setCuadCatalog(res.data);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/contracts', { ...form, contract_value: Number(form.contract_value) });
    addToast('Commercial contract created.', 'success');
    setShowModal(false);
    loadContracts();
  };

  const exportCsv = () => {
    if (!contracts.length) return;
    const headers = ['contract_number', 'title', 'vendor_name', 'customer_name', 'contract_value', 'currency', 'payment_terms', 'expiry_date', 'status'];
    const rows = contracts.map((c) => headers.map((h) => `"${String(c[h] ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'contracts_export.csv';
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Exported ${contracts.length} contracts to CSV.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Contracts (${total})`}
        subtitle="Commercial agreements, extracted CUAD clauses, and renewal deadlines"
        actions={
          <>
            <Button variant="secondary" onClick={openCuadCatalog}>
              <BookOpen className="w-4 h-4 text-[#176B5E]" />
              CUAD 41-Clause Taxonomy
            </Button>
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="w-4 h-4 text-[#64748B]" />
              Export CSV
            </Button>
            <Button variant="primary" onClick={() => setShowModal(true)}>
              <Plus className="w-4 h-4" />
              New Contract
            </Button>
          </>
        }
      />

      {/* Filters */}
      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadContracts()}
            placeholder="Search contract number, title, vendor, or customer..."
            className={`${INPUT_CLS} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={SELECT_CLS}
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Expiring Soon">Expiring Soon</option>
          <option value="Expired">Expired</option>
        </select>
        <Button variant="navy" onClick={loadContracts}>
          Search
        </Button>
      </Card>

      {/* Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-8 space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-10 bg-[#F1F5F9] rounded-lg animate-pulse" />
              ))}
            </div>
          ) : contracts.length === 0 ? (
            <div className="p-12 text-center text-[13px] text-[#64748B]">
              No contracts found. Upload a contract PDF/DOCX or create one manually.
            </div>
          ) : (
            <table className="w-full text-[13px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Contract #</th>
                  <th className="px-4 py-3">Vendor / Customer</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Terms</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {contracts.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#176B5E]">
                      <Link to={`/contracts/${c.id}`} className="hover:underline font-semibold">
                        {c.contract_number}
                      </Link>
                      <div className="text-[12px] font-normal text-[#64748B] truncate max-w-xs mt-0.5">{c.title}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#0F172A]">{c.vendor_name || 'N/A'}</div>
                      <div className="text-[12px] text-[#64748B]">{c.customer_name || 'N/A'}</div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[#0F172A] tabular-nums">
                      {c.contract_value != null ? `${c.currency || 'USD'} ${Number(c.contract_value).toLocaleString()}` : 'Null (Review)'}
                    </td>
                    <td className="px-4 py-3.5 text-[#475569]">{c.payment_terms || 'N/A'}</td>
                    <td className="px-4 py-3.5 text-[#475569] tabular-nums">{c.expiry_date || 'N/A'}</td>
                    <td className="px-4 py-3.5"><StatusBadge status={c.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <Link to={`/contracts/${c.id}`} className="text-[#176B5E] hover:text-[#11554A] font-medium text-[12px]">
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* CUAD 41-Clause Taxonomy Slide-Over Drawer */}
      {showCuadDrawer && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-sm z-50 flex justify-end animate-fade-in" onClick={() => setShowCuadDrawer(false)}>
          <div className="bg-[#FFFFFF] w-full max-w-xl h-full overflow-y-auto p-6 shadow-2xl border-l border-[#E2E8F0] space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A]">CUAD 41 Legal Clause Taxonomy</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">Processed from The Atticus Project CUADv1 (510 real commercial contracts)</p>
              </div>
              <button onClick={() => setShowCuadDrawer(false)} className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            {!cuadCatalog ? (
              <div className="text-[13px] text-[#64748B]">Loading CUAD catalog...</div>
            ) : (
              <div className="space-y-2.5">
                {(cuadCatalog.categories || []).map((cat, idx) => {
                  const freq = cuadCatalog.positive_contract_counts?.[cat.category] ?? 0;
                  return (
                    <div key={idx} className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[12px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F172A]">{idx + 1}. {cat.category}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#E5F4F1] text-[#176B5E] border border-[#BBE2DA] font-medium shrink-0 tabular-nums">
                          {freq} CUAD matches
                        </span>
                      </div>
                      <p className="text-[#64748B] leading-relaxed">{cat.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#FFFFFF] rounded-xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-[#E2E8F0] animate-modal-pop">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-[16px] font-semibold text-[#0F172A]">Create Commercial Contract</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-[#94A3B8] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                placeholder="Contract Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={INPUT_CLS}
                required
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
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.effective_date}
                  onChange={(e) => setForm({ ...form, effective_date: e.target.value })}
                  className={INPUT_CLS}
                />
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Contract Value"
                  value={form.contract_value}
                  onChange={(e) => setForm({ ...form, contract_value: e.target.value })}
                  className={INPUT_CLS}
                />
                <input
                  type="text"
                  placeholder="Payment Terms (e.g. Net 30)"
                  value={form.payment_terms}
                  onChange={(e) => setForm({ ...form, payment_terms: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Contract
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
