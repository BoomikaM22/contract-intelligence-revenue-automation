import React, { useEffect, useState } from 'react';
import { Activity, ArrowRight, CheckCircle2, Play, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { Button, Card, PageHeader, SELECT_CLS } from '../components/ui';
import { useToast } from '../context/ToastContext';

const WORKFLOW_OPTIONS = [
  { value: 'full_revenue_pipeline', label: 'Full Revenue Automation Pipeline' },
  { value: 'contract_analysis', label: 'Contract Analysis Agent' },
  { value: 'invoice_validation', label: 'Invoice Processing & PO Validation Agent' },
  { value: 'payment_monitoring', label: 'Payment Monitoring Agent' },
  { value: 'bi_report', label: 'Business Intelligence Agent' },
];

const PIPELINE_STAGES = [
  { name: 'ContractAnalysisAgent', title: '1. Contract Analysis', desc: '41 CUAD clauses & terms' },
  { name: 'InvoiceProcessingAgent', title: '2. Invoice & PO Match', desc: '3-way validation & duplicates' },
  { name: 'HumanApprovalGate', title: '3. Human Approval', desc: 'Required before ledger changes' },
  { name: 'PaymentMonitoringAgent', title: '4. Payment Monitor', desc: 'Overdue scan & reminder drafts' },
  { name: 'BusinessIntelligenceAgent', title: '5. BI Synthesis', desc: 'Executive revenue report' },
];

export default function AgentActivity() {
  const { addToast } = useToast();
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
      const res = await api.post('/ai/agent-workflow', { workflow_type: workflowType });
      addToast(`Executed ${res.data.steps_count} agent step(s).`, 'success');
      await loadExecutions();
    } finally {
      setRunning(false);
    }
  };

  const recentAgents = new Set(executions.slice(0, 6).map((e) => e.agent_name));

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Agent Activity & Orchestrator"
        subtitle="Controlled multi-agent execution logs with human-approval boundaries"
        actions={
          <>
            <select
              value={workflowType}
              onChange={(e) => setWorkflowType(e.target.value)}
              className={SELECT_CLS}
            >
              {WORKFLOW_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>{w.label}</option>
              ))}
            </select>
            <Button variant="primary" onClick={triggerWorkflow} disabled={running}>
              <Play className="w-4 h-4" />
              {running ? 'Running...' : 'Run Workflow'}
            </Button>
          </>
        }
      />

      {/* Interactive Pipeline Stepper */}
      <Card className="p-5 overflow-x-auto">
        <div className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-3.5">
          Orchestrator Governance Pipeline
        </div>
        <div className="flex items-center gap-2.5 min-w-[720px]">
          {PIPELINE_STAGES.map((stage, idx) => {
            const isGate = stage.name === 'HumanApprovalGate';
            const active = recentAgents.has(stage.name);
            return (
              <React.Fragment key={stage.name}>
                <div
                  className={`flex-1 p-3.5 rounded-xl border text-[12px] transition-colors ${
                    isGate
                      ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                      : active
                      ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#172554]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{stage.title}</span>
                    {isGate ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#D97706]" />
                    ) : active ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : null}
                  </div>
                  <div className="text-[11px] opacity-85 mt-1">{stage.desc}</div>
                </div>
                {idx < PIPELINE_STAGES.length - 1 && <ArrowRight className="w-4 h-4 text-[#94A3B8] shrink-0" />}
              </React.Fragment>
            );
          })}
        </div>
      </Card>

      {/* Execution Feed */}
      <div className="space-y-3">
        {executions.length === 0 ? (
          <Card className="p-10 text-center text-[13px] text-[#64748B]">
            No agent executions recorded yet. Click "Run Workflow" above to execute the pipeline.
          </Card>
        ) : (
          executions.map((ex) => (
            <Card key={ex.id} className="p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#2563EB]" />
                  <span className="font-semibold text-[#0F172A] text-[14px]">{ex.agent_name}</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">{ex.action}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {ex.requires_human_approval && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] font-semibold">
                      Human Approval Required
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#16A34A] font-semibold">{ex.status}</span>
                </div>
              </div>
              <div className="text-[12px] text-[#64748B]">
                Tools used: <span className="font-medium text-[#334155]">{(ex.tool_calls || []).join(', ') || 'None'}</span>
              </div>
              <pre className="bg-[#F8FAFC] p-3.5 rounded-lg text-[12px] font-mono text-[#334155] overflow-x-auto max-h-48 border border-[#E2E8F0]">
                {JSON.stringify(ex.output_summary, null, 2)}
              </pre>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
