import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import api from '../services/api';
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
    <div className="space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications &amp; Audit Trail</h1>
          <p className="text-sm text-slate-500">Overdue alerts, discrepancy flags, and immutable security audit logs</p>
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-sm font-medium">
          <button
            onClick={() => setTab('notifications')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              tab === 'notifications' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Alerts ({notifications.length})
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              tab === 'audit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
        </div>
      </div>

      {tab === 'notifications' ? (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">No alerts yet.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-2xl border p-4 flex items-start justify-between gap-4 shadow-sm transition ${
                  n.is_read ? 'opacity-75 border-slate-200' : 'border-indigo-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-slate-900">{n.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                  </div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-x-auto shadow-sm">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">User ID</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-800">{a.action}</td>
                  <td className="px-4 py-3">{a.entity_type}: {a.entity_id}</td>
                  <td className="px-4 py-3 font-mono">{a.user_id}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(a.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
