import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import { Button, INPUT_CLS, SELECT_CLS } from '../components/ui';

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
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 grid lg:grid-cols-2">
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
              Launch an Isolated AI Finance &amp; Contract Workspace in Seconds.
            </h2>
            <p className="text-[14px] text-emerald-50/85 leading-relaxed">
              Every organization gets tenant-isolated MongoDB collections, ChromaDB vector indexing,
              RBAC permissions, and immutable audit logging out of the box.
            </p>
            <div className="grid grid-cols-1 gap-2.5 pt-2 text-[13px]">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <FileCheck2 className="w-4 h-4 text-[#A7F3D0] shrink-0" />
                <span>Multi-Tenant Document &amp; RAG Vector Isolation</span>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <Bot className="w-4 h-4 text-[#6EE7B7] shrink-0" />
                <span>Seed 500 Synthetic Invoices with One Click After Signup</span>
              </div>
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm">
                <CheckCircle2 className="w-4 h-4 text-[#FDE68A] shrink-0" />
                <span>Role-Based Access Control (Admin, Finance Manager, Analyst, Viewer)</span>
              </div>
            </div>
          </div>

          <div className="text-[12px] text-emerald-100/75">
            bcrypt password hashing • HS256 JWT • Prompt-injection guardrails
          </div>
        </div>

        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md bg-[#FFFFFF]/95 rounded-[24px] border border-[#E6EFEF] shadow-[0_12px_36px_-10px_rgba(17,24,39,0.08)] p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-full bg-[#176B5E] flex items-center justify-center lg:hidden">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-[20px] font-semibold text-[#111827]">Create Organization Account</h1>
                <p className="text-[12px] text-[#6B7280]">Isolated workspace with JWT &amp; RBAC security</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-[#FFE4E6] border border-[#FECDD3] text-[13px] text-[#E11D48]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[13px] font-medium text-[#0F172A] mb-1">Full Name</label>
                <input
                  type="text"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#0F172A] mb-1">Organization Name</label>
                <input
                  type="text"
                  value={form.organization_name}
                  onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#0F172A] mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#0F172A] mb-1">Password (8+ chars)</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className={INPUT_CLS}
                  required
                />
              </div>
              <div>
                <label className="block text-[13px] font-medium text-[#0F172A] mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className={`${SELECT_CLS} w-full`}
                >
                  <option value="admin">Admin</option>
                  <option value="finance_manager">Finance Manager</option>
                  <option value="analyst">Analyst</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>

              <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full mt-1">
                {loading ? 'Creating workspace...' : 'Create Account'}
              </Button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[#64748B]">
              Already registered?{' '}
              <Link to="/login" className="text-[#176B5E] font-medium hover:underline">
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
