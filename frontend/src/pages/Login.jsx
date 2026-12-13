import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      const status = err.response?.status;
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (status === 404 || status === 405 || status >= 500 || !err.response) {
        setError(
          'Backend API server is not reachable from this URL. Start the local FastAPI server (http://127.0.0.1:5173) or connect your Render backend URL via VITE_API_URL on Vercel.'
        );
      } else {
        setError('Invalid credentials');
      }
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('demo@contractiq.ai');
    setPassword('DemoPass123!');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950">
      <div className="flex-1 grid lg:grid-cols-2">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white border-r border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight flex items-center gap-1.5">
              ContractIQ <Sparkles className="w-4 h-4 text-indigo-300" />
            </div>
            <div className="text-xs text-indigo-200/70">Enterprise Revenue &amp; Legal Intelligence</div>
          </div>
        </div>

        <div className="space-y-6 max-w-lg">
          <h2 className="text-3xl font-bold leading-tight">
            Turn Commercial Contracts &amp; Invoices into Audited Revenue Intelligence.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built with CUAD 41-clause extraction, Hybrid SentenceTransformer RAG with page citations,
            3-way PO validation, IsolationForest anomaly detection, and strict human approval gates.
          </p>
          <div className="grid grid-cols-1 gap-3 pt-2 text-sm">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <FileCheck2 className="w-5 h-5 text-indigo-400 shrink-0" />
              <span>41 CUAD Clause Extraction + Tesseract OCR Ingestion</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <Bot className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>4 Specialized AI Agents with Human-in-the-Loop Governance</span>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
              <span>3-Way Contract ↔ PO ↔ Invoice Reconciliation</span>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">
          Zero autonomous financial transfers • All ledger entries human-approved
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center lg:hidden">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Sign in to ContractIQ</h1>
              <p className="text-xs text-slate-500">Contract Intelligence &amp; Revenue Automation</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Work Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm disabled:opacity-60 transition"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={fillDemo}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition"
            >
              Fill Demo Workspace Credentials (Synthetic Data)
            </button>
          </div>

          <p className="mt-5 text-center text-sm text-slate-600">
            New to ContractIQ?{' '}
            <Link to="/register" className="text-indigo-600 font-semibold hover:underline">
              Create an organization account
            </Link>
          </p>
        </div>
      </div>
      </div>
      <Footer compact />
    </div>
  );
}
