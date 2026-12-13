import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    organization_name: '',
    email: '',
    password: '',
    role: 'admin',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      const status = err.response?.status;
      if (err.response?.data?.detail) {
        setError(err.response.data.detail);
      } else if (status === 404 || status === 405 || status >= 500 || !err.response) {
        setError(
          'Backend API server is not reachable from this URL. Use local http://127.0.0.1:5173 or connect your Render backend URL via VITE_API_URL.'
        );
      } else {
        setError('Registration failed');
      }
    } finally {
      setLoading(false);
    }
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
              Launch an Isolated AI Finance &amp; Contract Workspace in Seconds.
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Every organization gets tenant-isolated MongoDB collections, ChromaDB vector indexing,
              RBAC permissions, and immutable audit logging out of the box.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 text-sm">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <FileCheck2 className="w-5 h-5 text-indigo-400 shrink-0" />
                <span>Multi-Tenant Document &amp; RAG Vector Isolation</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <Bot className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Seed 500 Synthetic Invoices with One Click After Signup</span>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
                <span>Role-Based Access Control (Admin, Finance Manager, Analyst, Viewer)</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            bcrypt password hashing • HS256 JWT • Prompt-injection guardrails
          </div>
        </div>

        {/* Right Form Card */}
        <div className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200/80 p-8 animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center lg:hidden">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Create Organization Account</h1>
                <p className="text-xs text-slate-500">Isolated workspace with JWT &amp; RBAC security</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Organization Name</label>
                <input
                  type="text"
                  value={form.organization_name}
                  onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password (8+ chars)</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="admin">Admin</option>
                  <option value="finance_manager">Finance Manager</option>
                  <option value="analyst">Analyst</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm disabled:opacity-60 transition"
              >
                {loading ? 'Creating workspace...' : 'Create Account'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-600">
              Already registered?{' '}
              <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
      <Footer compact />
    </div>
  );
}
