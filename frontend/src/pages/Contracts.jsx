import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Download, Plus, Search, X } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contracts ({total})</h1>
          <p className="text-sm text-slate-500">Commercial agreements, extracted CUAD clauses, and renewal deadlines</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={openCuadCatalog}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-sm font-medium"
          >
            <BookOpen className="w-4 h-4" />
            CUAD 41-Clause Taxonomy
          </button>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Contract
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 shadow-xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadContracts()}
            placeholder="Search contract number, title, vendor, or customer..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Expiring Soon">Expiring Soon</option>
          <option value="Expired">Expired</option>
        </select>
        <button onClick={loadContracts} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium">
          Search
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading contracts...</div>
        ) : contracts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No contracts found. Upload a contract PDF/DOCX or create one manually.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Contract #</th>
                <th className="px-4 py-3">Vendor / Customer</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3">Terms</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {contracts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-indigo-700">
                    <Link to={`/contracts/${c.id}`}>{c.contract_number}</Link>
                    <div className="text-xs text-slate-500 truncate max-w-xs">{c.title}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{c.vendor_name || 'N/A'}</div>
                    <div className="text-xs text-slate-500">{c.customer_name || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {c.contract_value != null ? `${c.currency || 'USD'} ${Number(c.contract_value).toLocaleString()}` : 'Null (Review)'}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.payment_terms || 'N/A'}</td>
                  <td className="px-4 py-3 text-slate-600">{c.expiry_date || 'N/A'}</td>
                  <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/contracts/${c.id}`} className="text-indigo-600 hover:underline font-medium text-xs">
                      Inspect →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* CUAD 41-Clause Taxonomy Slide-Over Drawer */}
      {showCuadDrawer && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-50 flex justify-end" onClick={() => setShowCuadDrawer(false)}>
          <div className="bg-white w-full max-w-xl h-full overflow-y-auto p-6 shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">CUAD 41 Legal Clause Taxonomy</h2>
                <p className="text-xs text-slate-500">Processed from The Atticus Project CUADv1 (510 real commercial contracts)</p>
              </div>
              <button onClick={() => setShowCuadDrawer(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            {!cuadCatalog ? (
              <div className="text-sm text-slate-500">Loading CUAD catalog...</div>
            ) : (
              <div className="space-y-2.5">
                {(cuadCatalog.categories || []).map((cat, idx) => {
                  const freq = cuadCatalog.positive_contract_counts?.[cat.category] ?? 0;
                  return (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{idx + 1}. {cat.category}</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-medium">
                          {freq} CUAD matches
                        </span>
                      </div>
                      <p className="text-slate-600">{cat.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Create Commercial Contract</h2>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                type="text"
                placeholder="Contract Title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3">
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
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.effective_date}
                  onChange={(e) => setForm({ ...form, effective_date: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="date"
                  value={form.expiry_date}
                  onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  placeholder="Contract Value"
                  value={form.contract_value}
                  onChange={(e) => setForm({ ...form, contract_value: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
                <input
                  type="text"
                  placeholder="Payment Terms (e.g. Net 30)"
                  value={form.payment_terms}
                  onChange={(e) => setForm({ ...form, payment_terms: e.target.value })}
                  className="px-3 py-2 border rounded-xl text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl border text-sm">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium">
                  Save Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
