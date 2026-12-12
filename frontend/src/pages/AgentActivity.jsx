import React, { useEffect, useState } from 'react';
import { Activity, Play } from 'lucide-react';
import api from '../services/api';

const WORKFLOW_OPTIONS = [
  { value: 'full_revenue_pipeline', label: 'Full Revenue Automation Pipeline' },
  { value: 'contract_analysis', label: 'Contract Analysis Agent' },
  { value: 'invoice_validation', label: 'Invoice Processing & PO Validation Agent' },
  { value: 'payment_monitoring', label: 'Payment Monitoring Agent' },
  { value: 'bi_report', label: 'Business Intelligence Agent' },
];

export default function AgentActivity() {
  const [executions, setExecutions] = useState([]);
  const [workflowType, setWorkflowType] = useState('full_revenue_pipeline');
  const [running, setRunning] = useState(false);

  const loadExecutions = async () => {
    const res = await api.get('/ai/executions');
    setExecutions(res.data.items || []);
  };

  useEffect(() => {
    loadExecutions();
  }, []);

  const triggerWorkflow = async () => {
    setRunning(true);
    try {
      await api.post('/ai/agent-workflow', { workflow_type: workflowType });
      await loadExecutions();
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">AI Agent Activity &amp; Orchestrator</h1>
          <p className="text-sm text-slate-500">Controlled multi-agent execution logs with human-approval boundaries</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={workflowType}
            onChange={(e) => setWorkflowType(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            {WORKFLOW_OPTIONS.map((w) => (
              <option key={w.value} value={w.value}>{w.label}</option>
            ))}
          </select>
          <button
            onClick={triggerWorkflow}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <Play className="w-4 h-4" />
            {running ? 'Running...' : 'Run Workflow'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {executions.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No agent executions recorded yet. Click "Run Workflow" above to execute the pipeline.
          </div>
        ) : (
          executions.map((ex) => (
            <div key={ex.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold text-slate-900 text-sm">{ex.agent_name}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{ex.action}</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {ex.requires_human_approval && (
                    <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                      Human Approval Required
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">{ex.status}</span>
                </div>
              </div>
              <div className="text-xs text-slate-500">
                Tools used: {(ex.tool_calls || []).join(', ') || 'None'}
              </div>
              <pre className="bg-slate-50 p-3 rounded-lg text-xs text-slate-700 overflow-x-auto max-h-48">
                {JSON.stringify(ex.output_summary, null, 2)}
              </pre>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
