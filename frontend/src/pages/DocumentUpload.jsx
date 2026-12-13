import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, ShieldAlert, Trash2, UploadCloud } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, SELECT_CLS } from '../components/ui';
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
    <div className="space-y-6">
      <PageHeader
        title="Document Upload & OCR Ingestion"
        subtitle="Extracts text with Tesseract OCR fallback, sanitizes prompt injections, and indexes chunks into ChromaDB."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {SUPPORTED_FORMATS.map((fmt) => (
              <span key={fmt} className="px-2.5 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] text-[11px] font-medium text-[#475569]">
                {fmt}
              </span>
            ))}
          </div>
        }
      />

      <Card className="p-6">
        <form onSubmit={handleUpload} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-[13px] font-medium">{error}</div>}
          <label className="block border-2 border-dashed border-[#CBD5E1] hover:border-[#176B5E] hover:bg-[#E5F4F1]/40 rounded-xl p-8 text-center cursor-pointer transition-all">
            <div className="w-11 h-11 rounded-xl bg-[#E5F4F1] border border-[#CCE6E2] text-[#176B5E] flex items-center justify-center mx-auto mb-3">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div className="text-[14px] font-semibold text-[#0F172A]">Click to select a commercial document</div>
            <div className="text-[12px] text-[#64748B] mt-1">Max 20 MB • SHA-256 verified</div>
            <input
              type="file"
              accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            {file && (
              <p className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5F4F1] border border-[#BBE2DA] text-[#11554A] text-[12px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={SELECT_CLS}
            >
              <option value="">Auto-Classify Document</option>
              <option value="contract">Commercial Contract</option>
              <option value="invoice">Invoice</option>
              <option value="purchase_order">Purchase Order</option>
              <option value="receipt">Receipt</option>
            </select>

            <label className="inline-flex items-center gap-2 text-[13px] text-[#334155] cursor-pointer">
              <input
                type="checkbox"
                checked={autoExtract}
                onChange={(e) => setAutoExtract(e.target.checked)}
                className="rounded border-[#CBD5E1] text-[#176B5E] focus:ring-[#176B5E]"
              />
              Auto-extract structured fields &amp; CUAD clauses
            </label>

            <Button type="submit" variant="primary" size="md" disabled={uploading} className="ml-auto">
              {uploading ? 'Processing & Indexing...' : 'Upload & Ingest'}
            </Button>
          </div>
        </form>
      </Card>

      {result && (
        <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-5 space-y-2 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-[#166534]">Ingested: {result.filename}</h2>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] font-semibold">
              {result.doc_category} • {result.page_count} page(s) • {result.chunk_count} RAG chunks
            </span>
          </div>
          {result.prompt_injection_flagged && (
            <div className="flex items-center gap-2 text-[12px] text-[#92400E] bg-[#FFFBEB] px-3 py-2 rounded-lg border border-[#FDE68A]">
              <ShieldAlert className="w-4 h-4 shrink-0 text-[#D97706]" />
              Untrusted prompt-injection directive detected and sanitized automatically.
            </div>
          )}
          <p className="text-[12px] text-[#334155] whitespace-pre-wrap leading-relaxed">{result.extracted_preview}</p>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] font-semibold text-[#0F172A] text-[15px]">
          Uploaded Documents ({docs.length})
        </div>
        <div className="overflow-x-auto">
          {docs.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#64748B]">No documents uploaded yet.</div>
          ) : (
            <table className="w-full text-[13px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Filename</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Pages / Chunks</th>
                  <th className="px-4 py-3">OCR</th>
                  <th className="px-5 py-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {docs.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#0F172A] flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#176B5E] shrink-0" />
                      {d.filename}
                    </td>
                    <td className="px-4 py-3.5 capitalize text-[#475569]">{d.doc_category}</td>
                    <td className="px-4 py-3.5 text-[#475569] tabular-nums">{d.page_count}p / {d.chunk_count} chunks</td>
                    <td className="px-4 py-3.5 text-[#475569]">{d.ocr_used ? 'OCR Applied' : 'Native Text'}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button onClick={() => handleDelete(d.id)} className="text-[#DC2626] hover:text-[#B91C1C] p-1.5 rounded-lg hover:bg-[#FEF2F2] transition-colors">
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}
