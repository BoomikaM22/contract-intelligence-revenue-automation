import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function Settings() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [org, setOrg] = useState(null);

  useEffect(() => {
    api.get('/settings').then((res) => setOrg(res.data));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await api.put('/settings', {
      name: org.name,
      default_currency: org.default_currency,
      auto_flag_threshold_usd: Number(org.auto_flag_threshold_usd),
      require_dual_approval_above: Number(org.require_dual_approval_above),
    });
    setOrg(res.data);
    addToast('Organization governance settings saved.', 'success');
  };

  const handleSeed = async () => {
    const res = await api.post('/demo/seed-my-org');
    addToast(`Synthetic portfolio status: ${JSON.stringify(res.data)}`, 'info');
  };

  if (!org) return <div className="text-sm text-slate-500">Loading settings...</div>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Workspace Settings &amp; Governance</h1>
        <p className="text-sm text-slate-500">Approval thresholds, RBAC profile, and synthetic dataset management</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Organization Name</label>
          <input
            type="text"
            value={org.name || ''}
            onChange={(e) => setOrg({ ...org, name: e.target.value })}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Default Currency</label>
            <input
              type="text"
              value={org.default_currency || 'USD'}
              onChange={(e) => setOrg({ ...org, default_currency: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Auto-Flag Threshold ($)</label>
            <input
              type="number"
              value={org.auto_flag_threshold_usd || 25000}
              onChange={(e) => setOrg({ ...org, auto_flag_threshold_usd: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Dual Approval Above ($)</label>
            <input
              type="number"
              value={org.require_dual_approval_above || 50000}
              onChange={(e) => setOrg({ ...org, require_dual_approval_above: e.target.value })}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
            />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition">
          Save Settings
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-3 shadow-sm">
        <h2 className="font-semibold text-slate-900">Your Account &amp; Synthetic Data Tools</h2>
        <p className="text-sm text-slate-600">
          Signed in as <strong>{user?.email}</strong> ({user?.role}) in org <code className="px-1.5 py-0.5 bg-slate-100 rounded">{user?.organization_id}</code>.
        </p>
        <button
          type="button"
          onClick={handleSeed}
          className="px-4 py-2 rounded-xl border border-indigo-300 text-indigo-700 hover:bg-indigo-50 text-sm font-medium transition"
        >
          Seed My Organization with Synthetic Business Data
        </button>
      </div>
    </div>
  );
}
