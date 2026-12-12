import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import api from '../services/api';

export default function Notifications() {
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
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications &amp; Audit Trail</h1>
          <p className="text-sm text-slate-500">Overdue alerts, discrepancy flags, and immutable security audit logs</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('notifications')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium ${
              tab === 'notifications' ? 'bg-indigo-600 text-white' : 'bg-white border text-slate-700'
            }`}
          >
            Alerts ({notifications.length})
          </button>
          <button
            onClick={() => setTab('audit')}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium ${
              tab === 'audit' ? 'bg-indigo-600 text-white' : 'bg-white border text-slate-700'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
        </div>
      </div>

      {tab === 'notifications' ? (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-xl border p-8 text-center text-sm text-slate-500">No alerts yet.</div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-xl border p-4 flex items-start justify-between gap-4 ${
                  n.is_read ? 'opacity-75 border-slate-200' : 'border-indigo-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className="w-4 h-4 mt-1 text-indigo-600" />
                  <div>
                    <div className="font-semibold text-sm text-slate-900">{n.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
                  </div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs text-slate-700 hover:bg-slate-50"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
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
                <tr key={a.id}>
                  <td className="px-4 py-2.5 font-semibold text-slate-800">{a.action}</td>
                  <td className="px-4 py-2.5">{a.entity_type}: {a.entity_id}</td>
                  <td className="px-4 py-2.5 font-mono">{a.user_id}</td>
                  <td className="px-4 py-2.5 text-slate-500">{new Date(a.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
