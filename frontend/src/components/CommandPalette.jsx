import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Bot,
  FileCheck2,
  FileText,
  PackageCheck,
  Receipt,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import api from '../services/api';

const QUICK_NAV = [
  { label: 'Upload Contract or Invoice (OCR + RAG)', path: '/upload', icon: UploadCloud },
  { label: 'Ask AI Document Assistant (RAG)', path: '/assistant', icon: Bot },
  { label: 'Run Multi-Agent Workflow Orchestrator', path: '/agents', icon: Activity },
  { label: 'View Disputed & Duplicate Invoices', path: '/invoices', icon: Receipt },
];

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get('/search', { params: { q: query.trim() } });
        setResults(res.data);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const go = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-start justify-center pt-20 px-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200">
          <Search className="w-5 h-5 text-indigo-600" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contracts, invoices, PO numbers, vendors, or jump to a workflow..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {loading && <div className="text-xs text-slate-500 px-2 py-2">Searching workspace records...</div>}

          {results && (
            <div className="space-y-3">
              {results.contracts?.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 uppercase mb-1">Contracts</div>
                  {results.contracts.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => go(`/contracts/${c.id}`)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 text-left text-sm"
                    >
                      <span className="flex items-center gap-2.5">
                        <FileCheck2 className="w-4 h-4 text-indigo-600" />
                        <span className="font-medium text-slate-900">{c.contract_number}</span>
                        <span className="text-slate-500 truncate max-w-xs">{c.vendor_name}</span>
                      </span>
                      <span className="text-xs text-slate-500">{c.status}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.invoices?.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 uppercase mb-1">Invoices</div>
                  {results.invoices.map((inv) => (
                    <button
                      key={inv.id}
                      onClick={() => go(`/invoices/${inv.id}`)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 text-left text-sm"
                    >
                      <span className="flex items-center gap-2.5">
                        <Receipt className="w-4 h-4 text-emerald-600" />
                        <span className="font-medium text-slate-900">{inv.invoice_number}</span>
                        <span className="text-slate-500 truncate max-w-xs">{inv.vendor_name}</span>
                      </span>
                      <span className="text-xs font-medium text-slate-700">${Number(inv.total_amount).toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.purchase_orders?.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 uppercase mb-1">Purchase Orders</div>
                  {results.purchase_orders.map((po) => (
                    <button
                      key={po.id}
                      onClick={() => go('/purchase-orders')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 text-left text-sm"
                    >
                      <span className="flex items-center gap-2.5">
                        <PackageCheck className="w-4 h-4 text-sky-600" />
                        <span className="font-medium text-slate-900">{po.po_number}</span>
                        <span className="text-slate-500">{po.vendor_name}</span>
                      </span>
                      <span className="text-xs text-slate-700">${Number(po.total_amount).toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.documents?.length > 0 && (
                <div>
                  <div className="px-2 text-[11px] font-semibold text-slate-400 uppercase mb-1">Documents</div>
                  {results.documents.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => go('/upload')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 text-left text-sm"
                    >
                      <span className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-amber-600" />
                        <span className="font-medium text-slate-900">{d.filename}</span>
                      </span>
                      <span className="text-xs capitalize text-slate-500">{d.doc_category}</span>
                    </button>
                  ))}
                </div>
              )}

              {!results.contracts?.length &&
                !results.invoices?.length &&
                !results.purchase_orders?.length &&
                !results.documents?.length && (
                  <div className="text-center py-6 text-sm text-slate-500">No matching records found for "{query}".</div>
                )}
            </div>
          )}

          <div>
            <div className="px-2 text-[11px] font-semibold text-slate-400 uppercase mb-1">Quick Actions</div>
            {QUICK_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => go(item.path)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 text-left text-sm text-slate-700"
                >
                  <Icon className="w-4 h-4 text-indigo-600" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
