import React, { useEffect, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import api from '../services/api';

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
    <div className="space-y-4 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Document Assistant (RAG)</h1>
          <p className="text-sm text-slate-500">Hybrid semantic + keyword retrieval with source citations &amp; organization isolation</p>
        </div>
        <select
          value={selectedDoc}
          onChange={(e) => setSelectedDoc(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="">All Uploaded Documents &amp; Ledger</option>
          {docs.map((d) => (
            <option key={d.id} value={d.id}>
              {d.filename} ({d.doc_category})
            </option>
          ))}
        </select>
      </div>

      {/* Suggested prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((sq) => (
          <button
            key={sq}
            onClick={() => askQuestion(sq)}
            className="text-xs px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
          >
            {sq}
          </button>
        ))}
      </div>

      {/* Chat thread */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 min-h-[380px] max-h-[540px] overflow-y-auto shadow-sm">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-3xl rounded-xl p-4 text-sm ${
                m.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-50 border border-slate-200 text-slate-800'
              }`}
            >
              {m.role === 'assistant' && (
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                  <Bot className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{m.provider || 'ContractIQ RAG'}</span>
                  {m.grounded === false && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">No Matching Evidence</span>
                  )}
                </div>
              )}
              <div className="whitespace-pre-wrap">{m.text}</div>

              {m.citations?.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-200 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-600">Sources &amp; Page Citations:</div>
                  {m.citations.map((c, cIdx) => (
                    <div key={cIdx} className="text-xs bg-white p-2 rounded border border-slate-200">
                      <span className="font-medium text-indigo-700">
                        {c.filename} (p.{c.page_number}, score {c.score})
                      </span>
                      <p className="text-slate-600 mt-0.5 line-clamp-2">{c.excerpt}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <div className="text-xs text-slate-500">Retrieving chunks and synthesizing grounded answer...</div>}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askQuestion();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about payment terms, renewal clauses, overdue invoices..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60"
        >
          <Send className="w-4 h-4" /> Ask
        </button>
      </form>
    </div>
  );
}
