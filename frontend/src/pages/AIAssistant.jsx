import React, { useEffect, useState } from 'react';
import { Bot, FileText, Send, Sparkles } from 'lucide-react';
import api from '../services/api';
import { Button, Card, INPUT_CLS, SELECT_CLS } from '../components/ui';

const SUGGESTED_QUESTIONS = [
  'What are the payment terms?',
  'What is the contract value?',
  'When does the contract expire?',
  'What happens when payment is delayed?',
  'Which invoices are overdue?',
  'Which invoices have discrepancies?',
];

export default function AIAssistant() {
  const [docs, setDocs] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState('');
  const [docPreview, setDocPreview] = useState(null);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Ask me anything about your uploaded contracts, invoices, overdue balances, or discrepancies. Every document answer includes file and page citations.',
      citations: [],
    },
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get('/documents')
      .then((res) => setDocs(res.data.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedDoc) {
      setDocPreview(null);
      return;
    }
    api
      .get(`/documents/${selectedDoc}`)
      .then((res) => setDocPreview(res.data))
      .catch(() => setDocPreview(null));
  }, [selectedDoc]);

  const askQuestion = async (qText) => {
    const q = (qText || question).trim();
    if (!q) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    if (!qText) setQuestion('');
    setLoading(true);
    try {
      const res = await api.post('/ai/chat', {
        question: q,
        document_id: selectedDoc || null,
        top_k: 5,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          citations: res.data.citations || [],
          grounded: res.data.grounded,
          provider: res.data.provider,
          confidence: res.data.confidence,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.response?.data?.detail || 'Failed to query RAG assistant.',
          citations: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A] flex items-center gap-2">
            AI Document Assistant (Hybrid RAG) <Sparkles className="w-5 h-5 text-[#176B5E]" />
          </h1>
          <p className="text-[13px] text-[#64748B] mt-1">SentenceTransformer + ChromaDB retrieval with page citations &amp; organization isolation</p>
        </div>
        <select
          value={selectedDoc}
          onChange={(e) => setSelectedDoc(e.target.value)}
          className={SELECT_CLS}
        >
          <option value="">All Uploaded Documents &amp; Ledger</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename} ({d.doc_category})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Context Panel */}
        <Card className="lg:col-span-4 p-5 space-y-4 h-fit">
          <div>
            <h2 className="text-[14px] font-semibold text-[#0F172A] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#176B5E]" />
              {docPreview ? docPreview.filename : 'Workspace RAG Context'}
            </h2>
            {docPreview ? (
              <div className="mt-2.5 space-y-2 text-[12px]">
                <div className="text-[#64748B]">
                  Category: <strong className="capitalize text-[#0F172A]">{docPreview.doc_category}</strong> • {docPreview.page_count} page(s) • {docPreview.chunk_count} chunks
                </div>
                <pre className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] font-mono text-[#334155] whitespace-pre-wrap max-h-72 overflow-y-auto">
                  {docPreview.full_text?.slice(0, 2200) || docPreview.extracted_preview}
                </pre>
              </div>
            ) : (
              <p className="text-[12px] text-[#64748B] mt-2 leading-relaxed">
                Select a specific document from the dropdown to inspect its extracted text side-by-side, or query across all uploaded files and live MongoDB invoices.
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E8F0]">
            <div className="text-[12px] font-semibold text-[#0F172A] mb-2">Suggested Queries</div>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_QUESTIONS.map((sq) => (
                <button
                  key={sq}
                  onClick={() => askQuestion(sq)}
                  className="text-left text-[12px] px-3 py-2 rounded-lg bg-[#F8FAFC] text-[#176B5E] hover:bg-[#E5F4F1] border border-[#E2E8F0] hover:border-[#BBE2DA] font-medium transition-colors"
                >
                  {sq}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Right Chat Thread */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <Card className="p-5 space-y-4 min-h-[420px] max-h-[560px] overflow-y-auto">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-2xl rounded-xl p-4 text-[13px] ${
                    m.role === 'user'
                      ? 'bg-[#176B5E] text-white shadow-sm'
                      : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A]'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="flex items-center gap-2 text-[11px] text-[#64748B] mb-1.5">
                      <Bot className="w-3.5 h-3.5 text-[#176B5E]" />
                      <span className="font-medium text-[#475569]">{m.provider || 'ContractIQ RAG'}</span>
                      {m.confidence > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#E5F4F1] border border-[#BBE2DA] text-[#176B5E] font-semibold tabular-nums">
                          {Math.round(m.confidence * 100)}% conf
                        </span>
                      )}
                      {m.grounded === false && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] font-medium">
                          No Matching Evidence
                        </span>
                      )}
                    </div>
                  )}
                  <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>

                  {m.citations?.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#475569] uppercase tracking-wider">Sources &amp; Page Citations:</div>
                      {m.citations.map((c, cIdx) => (
                        <div key={cIdx} className="text-[12px] bg-[#FFFFFF] p-2.5 rounded-lg border border-[#E2E8F0]">
                          <span className="font-semibold text-[#176B5E]">
                            {c.filename} (p.{c.page_number}, score {c.score})
                          </span>
                          <p className="text-[#475569] mt-0.5 line-clamp-2">{c.excerpt}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && <div className="text-[12px] text-[#64748B] animate-pulse">Retrieving chunks and synthesizing grounded answer...</div>}
          </Card>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion();
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about payment terms, renewal clauses, overdue invoices..."
              className={`${INPUT_CLS} h-10`}
            />
            <Button type="submit" variant="primary" size="md" disabled={loading} className="h-10 px-5 shrink-0">
              <Send className="w-4 h-4" /> Ask
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
