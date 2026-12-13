import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function Notifications() {
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [tab, setTab] = useState('notifications');

  const load = async () => {
    const [nRes, aRes] = await Promise.all([api.get('/notifications'), api.get('/audit-logs')]);
    setNotifications(nRes.data.items || []);
    setAuditLogs(aRes.data.items || []);
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    await api.post(`/notifications/${id}/read`);
    addToast('Notification marked as read.', 'info');
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Audit Trail"
        subtitle="Overdue alerts, discrepancy flags, and immutable security audit logs"
        actions={
          <div className="inline-flex rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] p-1 text-[13px] font-medium">
            <button
              onClick={() => setTab('notifications')}
              className={`px-3.5 py-1.5 rounded-md transition-all ${
                tab === 'notifications' ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Alerts ({notifications.length})
            </button>
            <button
              onClick={() => setTab('audit')}
              className={`px-3.5 py-1.5 rounded-md transition-all ${
                tab === 'audit' ? 'bg-[#FFFFFF] text-[#0F172A] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              Audit Logs ({auditLogs.length})
            </button>
          </div>
        }
      />

      {tab === 'notifications' ? (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <Card className="p-10 text-center text-[13px] text-[#64748B]">No alerts yet.</Card>
          ) : (
            notifications.map((n) => (
              <Card
                key={n.id}
                className={`p-4 flex items-start justify-between gap-4 transition ${
                  n.is_read ? 'opacity-75' : 'border-[#BBE2DA]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-[#E5F4F1] border border-[#CCE6E2] text-[#176B5E]">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-[13px] text-[#0F172A]">{n.title}</div>
                    <div className="text-[12px] text-[#475569] mt-0.5">{n.message}</div>
                  </div>
                </div>
                {!n.is_read && (
                  <Button variant="secondary" size="sm" onClick={() => markRead(n.id)}>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" /> Mark Read
                  </Button>
                )}
              </Card>
            ))
          )}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">User ID</th>
                  <th className="px-5 py-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {auditLogs.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A]">{a.action}</td>
                    <td className="px-4 py-3.5 text-[#334155]">{a.entity_type}: {a.entity_id}</td>
                    <td className="px-4 py-3.5 font-mono text-[#475569]">{a.user_id}</td>
                    <td className="px-5 py-3.5 text-[#64748B] tabular-nums">{new Date(a.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
