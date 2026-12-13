import React, { useEffect, useState } from 'react';
import { Button, Card, CardHeader, INPUT_CLS, PageHeader } from '../components/ui';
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

  if (!org) {
    return (
      <div className="space-y-4 max-w-3xl">
        <div className="h-12 w-72 bg-[#E2E8F0]/60 rounded-lg animate-pulse" />
        <div className="h-56 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Workspace Settings & Governance"
        subtitle="Approval thresholds, RBAC profile, and synthetic dataset management"
      />

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#334155] mb-1.5">Organization Name</label>
            <input
              type="text"
              value={org.name || ''}
              onChange={(e) => setOrg({ ...org, name: e.target.value })}
              className={INPUT_CLS}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1.5">Default Currency</label>
              <input
                type="text"
                value={org.default_currency || 'USD'}
                onChange={(e) => setOrg({ ...org, default_currency: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1.5">Auto-Flag Threshold ($)</label>
              <input
                type="number"
                value={org.auto_flag_threshold_usd || 25000}
                onChange={(e) => setOrg({ ...org, auto_flag_threshold_usd: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#475569] mb-1.5">Dual Approval Above ($)</label>
              <input
                type="number"
                value={org.require_dual_approval_above || 50000}
                onChange={(e) => setOrg({ ...org, require_dual_approval_above: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div className="pt-1">
            <Button type="submit" variant="primary" size="md">
              Save Settings
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader title="Your Account & Synthetic Data Tools" />
        <div className="p-6 space-y-3.5">
          <p className="text-[13px] text-[#475569]">
            Signed in as <strong className="text-[#0F172A]">{user?.email}</strong> ({user?.role}) in org{' '}
            <code className="px-1.5 py-0.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded text-[12px] font-mono text-[#0F172A]">
              {user?.organization_id}
            </code>.
          </p>
          <Button type="button" variant="secondary" onClick={handleSeed}>
            Seed My Organization with Synthetic Business Data
          </Button>
        </div>
      </Card>
    </div>
  );
}
