import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import { Button, INPUT_CLS } from '../components/ui';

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
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 grid lg:grid-cols-2">
        {/* Left Enterprise Showcase */}
        <div
          className="hidden lg:flex flex-col justify-between p-12 text-white"
          style={{ background: 'linear-gradient(145deg, #27796E 0%, #114B43 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-[16px] tracking-tight">ContractIQ</div>
              <div className="text-[12px] text-emerald-100/80">Enterprise Revenue &amp; Legal Intelligence</div>
            </div>
          </div>

          <div className="space-y-6 max-w-lg">
            <h2 className="text-[28px] font-semibold leading-snug tracking-tight">
              Turn Commercial Contracts &amp; Invoices into Audited Revenue Intelligence.
            </h2>
            <p className="text-[14px] text-emerald-50/85 leading-relaxed">
              Built with CUAD 41-clause extraction, Hybrid SentenceTransformer RAG with page citations,
              3-way PO validation, IsolationForest anomaly detection, and strict human approval gates.
            </p>
            <div className="grid grid-cols-1 gap-2.5 pt-2 text-[13px]">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <FileCheck2 className="w-4 h-4 text-[#A7F3D0] shrink-0" />
                <span>41 CUAD Clause Extraction + Tesseract OCR Ingestion</span>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <Bot className="w-4 h-4 text-[#6EE7B7] shrink-0" />
                <span>4 Specialized AI Agents with Human-in-the-Loop Governance</span>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <CheckCircle2 className="w-4 h-4 text-[#FDE68A] shrink-0" />
                <span>3-Way Contract ↔ PO ↔ Invoice Reconciliation</span>
              </div>
            </div>
          </div>

          <div className="text-[12px] text-emerald-100/75">
            Zero autonomous financial transfers • All ledger entries human-approved
          </div>
        </div>

        {/* Right Login Form */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md bg-[#FFFFFF]/95 rounded-[24px] border border-[#E6EFEF] shadow-[0_12px_36px_-10px_rgba(17,24,39,0.08)] p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-full bg-[#176B5E] flex items-center justify-center lg:hidden">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-[20px] font-semibold text-[#111827]">Sign in to ContractIQ</h1>
                <p className="text-[12px] text-[#6B7280]">Contract Intelligence &amp; Revenue Automation</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-[#FFE4E6] border border-[#FECDD3] text-[13px] text-[#E11D48]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#111827] mb-1.5">Work Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className={`${INPUT_CLS} h-10`}
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#111827] mb-1.5">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${INPUT_CLS} h-10`}
                  required
                />
              </div>
              <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-4 pt-4 border-t border-[#EFF4F4]">
              <Button type="button" variant="secondary" size="md" onClick={fillDemo} className="w-full text-[12px]">
                Fill Demo Workspace Credentials (Synthetic Data)
              </Button>
            </div>

            <p className="mt-5 text-center text-[13px] text-[#6B7280]">
              New to ContractIQ?{' '}
              <Link to="/register" className="text-[#176B5E] font-semibold hover:underline">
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
