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
    <div className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-sm flex items-start justify-center pt-20 px-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl bg-[#FFFFFF] rounded-xl shadow-xl border border-[#E2E8F0] overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E2E8F0]">
          <Search className="w-4 h-4 text-[#2563EB]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search contracts, invoices, PO numbers, vendors, or jump to a workflow..."
            className="flex-1 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button onClick={onClose} className="p-1 rounded-md text-[#64748B] hover:bg-[#F1F5F9]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {loading && <div className="text-[12px] text-[#64748B] px-2 py-2">Searching workspace records...</div>}

          {results && (
            <div className="space-y-3">
              {results.contracts?.length > 0 && (
                <div>
                  <div className="px-2 text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">Contracts</div>
                  {results.contracts.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => go(`/contracts/${c.id}`)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F1F5F9] text-left text-[13px]"
                    >
                      <span className="flex items-center gap-2.5">
                        <FileCheck2 className="w-4 h-4 text-[#2563EB]" />
                        <span className="font-medium text-[#0F172A]">{c.contract_number}</span>
                        <span className="text-[#64748B] truncate max-w-xs">{c.vendor_name}</span>
                      </span>
                      <span className="text-[12px] text-[#64748B]">{c.status}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.invoices?.length > 0 && (
                <div>
                  <div className="px-2 text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">Invoices</div>
                  {results.invoices.map((inv) => (
                    <button
                      key={inv.id}
                      onClick={() => go(`/invoices/${inv.id}`)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F1F5F9] text-left text-[13px]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Receipt className="w-4 h-4 text-[#16A34A]" />
                        <span className="font-medium text-[#0F172A]">{inv.invoice_number}</span>
                        <span className="text-[#64748B] truncate max-w-xs">{inv.vendor_name}</span>
                      </span>
                      <span className="text-[12px] font-medium text-[#0F172A] tabular-nums">${Number(inv.total_amount).toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.purchase_orders?.length > 0 && (
                <div>
                  <div className="px-2 text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">Purchase Orders</div>
                  {results.purchase_orders.map((po) => (
                    <button
                      key={po.id}
                      onClick={() => go('/purchase-orders')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F1F5F9] text-left text-[13px]"
                    >
                      <span className="flex items-center gap-2.5">
                        <PackageCheck className="w-4 h-4 text-[#2563EB]" />
                        <span className="font-medium text-[#0F172A]">{po.po_number}</span>
                        <span className="text-[#64748B]">{po.vendor_name}</span>
                      </span>
                      <span className="text-[12px] text-[#0F172A] tabular-nums">${Number(po.total_amount).toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.documents?.length > 0 && (
                <div>
                  <div className="px-2 text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">Documents</div>
                  {results.documents.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => go('/upload')}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F1F5F9] text-left text-[13px]"
                    >
                      <span className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-[#D97706]" />
                        <span className="font-medium text-[#0F172A]">{d.filename}</span>
                      </span>
                      <span className="text-[12px] capitalize text-[#64748B]">{d.doc_category}</span>
                    </button>
                  ))}
                </div>
              )}

              {!results.contracts?.length &&
                !results.invoices?.length &&
                !results.purchase_orders?.length &&
                !results.documents?.length && (
                  <div className="text-center py-6 text-[13px] text-[#64748B]">No matching records found for "{query}".</div>
                )}
            </div>
          )}

          <div>
            <div className="px-2 text-[10px] font-semibold text-[#94A3B8] uppercase tracking-wider mb-1">Quick Actions</div>
            {QUICK_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => go(item.path)}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#F1F5F9] text-left text-[13px] text-[#0F172A]"
                >
                  <Icon className="w-4 h-4 text-[#2563EB]" />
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
