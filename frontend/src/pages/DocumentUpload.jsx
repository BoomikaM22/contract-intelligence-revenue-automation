import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, ShieldAlert, Trash2, UploadCloud } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const SUPPORTED_FORMATS = ['PDF (Native + OCR)', 'DOCX', 'TXT', 'PNG', 'JPG / JPEG'];

export default function DocumentUpload() {
  const { addToast } = useToast();
  const [docs, setDocs] = useState([]);
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState('');
  const [autoExtract, setAutoExtract] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const loadDocs = async () => {
    const res = await api.get('/documents');
    setDocs(res.data.items || []);
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, DOCX, TXT, PNG, or JPG file.');
      return;
    }
    setError('');
    setUploading(true);
    setResult(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (category) formData.append('doc_category', category);
      formData.append('auto_extract', String(autoExtract));
      const res = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      setFile(null);
      addToast(`Ingested ${res.data.filename} (${res.data.chunk_count} RAG chunks).`, 'success');
      await loadDocs();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Document upload failed';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/documents/${id}`);
    addToast('Document removed from repository and vector store.', 'info');
    loadDocs();
  };

  return (
    <div className="space-y-6 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Document Upload &amp; OCR Ingestion</h1>
          <p className="text-sm text-slate-500">
            Extracts text with Tesseract OCR fallback, sanitizes prompt injections, and indexes chunks into ChromaDB.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUPPORTED_FORMATS.map((fmt) => (
            <span key={fmt} className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
              {fmt}
            </span>
          ))}
        </div>
      </div>

      <form onSubmit={handleUpload} className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-sm">
        {error && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
        <label className="block border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50/30 rounded-2xl p-8 text-center cursor-pointer transition-all">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <div className="text-sm font-semibold text-slate-800">Click to select a commercial document</div>
          <div className="text-xs text-slate-500 mt-1">Max 20 MB • SHA-256 verified</div>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          {file && (
            <p className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">Auto-Classify Document</option>
            <option value="contract">Commercial Contract</option>
            <option value="invoice">Invoice</option>
            <option value="purchase_order">Purchase Order</option>
            <option value="receipt">Receipt</option>
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={autoExtract}
              onChange={(e) => setAutoExtract(e.target.checked)}
            />
            Auto-extract structured fields &amp; CUAD clauses
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="ml-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition"
          >
            {uploading ? 'Processing & Indexing...' : 'Upload & Ingest'}
          </button>
        </div>
      </form>

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-2 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-emerald-900">Ingested: {result.filename}</h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-200/80 text-emerald-900 font-semibold">
              {result.doc_category} • {result.page_count} page(s) • {result.chunk_count} RAG chunks
            </span>
          </div>
          {result.prompt_injection_flagged && (
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-100 px-3 py-2 rounded-xl border border-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Untrusted prompt-injection directive detected and sanitized automatically.
            </div>
          )}
          <p className="text-xs text-slate-700 whitespace-pre-wrap">{result.extracted_preview}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 font-semibold text-slate-900 text-sm">
          Uploaded Documents ({docs.length})
        </div>
        {docs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No documents uploaded yet.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Filename</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Pages / Chunks</th>
                <th className="px-4 py-3">OCR</th>
                <th className="px-4 py-3 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-medium text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    {d.filename}
                  </td>
                  <td className="px-4 py-3 capitalize">{d.doc_category}</td>
                  <td className="px-4 py-3">{d.page_count}p / {d.chunk_count} chunks</td>
                  <td className="px-4 py-3">{d.ocr_used ? 'OCR Applied' : 'Native Text'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleDelete(d.id)} className="text-rose-600 hover:text-rose-800 p-1 rounded-lg hover:bg-rose-50">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
