import React, { useEffect, useState } from 'react';
import { FileText, ShieldAlert, Trash2, UploadCloud } from 'lucide-react';
import api from '../services/api';

export default function DocumentUpload() {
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
      await loadDocs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Document upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/documents/${id}`);
    loadDocs();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Document Upload &amp; OCR Ingestion</h1>
        <p className="text-sm text-slate-500">
          Supports PDF (with Tesseract OCR fallback), DOCX, TXT, PNG, and JPG. Automatically chunks &amp; indexes for RAG.
        </p>
      </div>

      <form onSubmit={handleUpload} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 shadow-sm">
        {error && <div className="p-3 rounded-lg bg-rose-50 text-rose-700 text-sm">{error}</div>}
        <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 transition">
          <UploadCloud className="w-8 h-8 text-indigo-600 mx-auto mb-2" />
          <input
            type="file"
            accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="text-sm text-slate-600"
          />
          {file && <p className="mt-2 text-xs font-medium text-indigo-700">Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)</p>}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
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
            Auto-extract structured fields &amp; clauses
          </label>

          <button
            type="submit"
            disabled={uploading}
            className="ml-auto px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60"
          >
            {uploading ? 'Processing & Indexing...' : 'Upload & Ingest'}
          </button>
        </div>
      </form>

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-emerald-900">Ingested: {result.filename}</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-emerald-200 text-emerald-900">
              {result.doc_category} • {result.page_count} page(s) • {result.chunk_count} RAG chunks
            </span>
          </div>
          {result.prompt_injection_flagged && (
            <div className="flex items-center gap-2 text-xs text-amber-800 bg-amber-100 px-3 py-1.5 rounded">
              <ShieldAlert className="w-4 h-4" />
              Untrusted prompt-injection directive detected and sanitized automatically.
            </div>
          )}
          <p className="text-xs text-slate-700 whitespace-pre-wrap">{result.extracted_preview}</p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-200 font-semibold text-slate-900 text-sm">
          Uploaded Documents ({docs.length})
        </div>
        {docs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No documents uploaded yet.</div>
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
                <tr key={d.id}>
                  <td className="px-4 py-3 font-medium text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-500" />
                    {d.filename}
                  </td>
                  <td className="px-4 py-3 capitalize">{d.doc_category}</td>
                  <td className="px-4 py-3">{d.page_count}p / {d.chunk_count} chunks</td>
                  <td className="px-4 py-3">{d.ocr_used ? 'OCR Applied' : 'Native Text'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => handleDelete(d.id)} className="text-rose-600 hover:text-rose-800">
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
