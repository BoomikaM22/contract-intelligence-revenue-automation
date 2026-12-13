import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Bot, Edit3, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { Button, Card, CardHeader, INPUT_CLS, SELECT_CLS } from '../components/ui';
import { useToast } from '../context/ToastContext';

export default function ContractDetails() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [contract, setContract] = useState(null);
  const [agentRun, setAgentRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  const loadContract = () => {
    setLoading(true);
    api
      .get(`/contracts/${id}`)
      .then((res) => {
        setContract(res.data);
        setEditForm({
          payment_terms: res.data.payment_terms || '',
          expiry_date: res.data.expiry_date || '',
          contract_value: res.data.contract_value ?? '',
          status: res.data.status || 'Active',
        });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadContract();
  }, [id]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await api.post('/ai/analyze-contract', { contract_id: id });
      setAgentRun(res.data);
      addToast('ContractAnalysisAgent execution completed.', 'success');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const payload = {
      payment_terms: editForm.payment_terms || null,
      expiry_date: editForm.expiry_date || null,
      status: editForm.status,
      needs_human_review: false,
    };
    if (editForm.contract_value !== '') {
      payload.contract_value = Number(editForm.contract_value);
    }
    const res = await api.put(`/contracts/${id}`, payload);
    setContract(res.data);
    setEditing(false);
    addToast('Contract updated & marked reviewed.', 'success');
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-14 w-80 bg-[#E2E8F0]/60 rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-36 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }
  if (!contract) return <div className="text-[13px] font-medium text-[#DC2626]">Contract not found.</div>;

  const presentClauses = (contract.clauses || []).filter((c) => c.present);
  const highRiskCount = presentClauses.filter((c) => c.risk_level === 'high').length;
  const medRiskCount = presentClauses.filter((c) => c.risk_level === 'medium').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link to="/contracts" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#176B5E] hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Contracts
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[24px] font-semibold tracking-tight text-[#0F172A]">{contract.contract_number}</h1>
            <StatusBadge status={contract.status} />
            {contract.needs_human_review && <StatusBadge status="Pending Approval" />}
          </div>
          <p className="text-[13px] text-[#64748B] mt-1">{contract.title}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Edit3 className="w-4 h-4 text-[#64748B]" /> Edit Terms
          </Button>
          <Button variant="primary" onClick={runAnalysis} disabled={analyzing}>
            <Bot className="w-4 h-4" />
            {analyzing ? 'Analyzing...' : 'Run Contract Analysis Agent'}
          </Button>
        </div>
      </div>

      {contract.missing_fields?.length > 0 && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex items-start gap-3 text-[13px] text-[#92400E]">
          <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-[#78350F]">Human Review Flagged — Missing Extracted Fields</div>
            <div className="text-[12px] mt-0.5">
              Fields kept <code className="px-1 py-0.5 rounded bg-[#FEF3C7] font-mono text-[11px]">null</code> (never fabricated): {contract.missing_fields.join(', ')}
            </div>
          </div>
        </div>
      )}

      {agentRun && (
        <div className="bg-[#E5F4F1] border border-[#BBE2DA] rounded-xl p-4 text-[13px]">
          <div className="font-semibold text-[#114B43]">ContractAnalysisAgent Execution ({agentRun.id})</div>
          <pre className="mt-2 text-[12px] text-[#1E293B] whitespace-pre-wrap overflow-x-auto font-mono bg-[#FFFFFF]/80 p-3 rounded-lg border border-[#CCE6E2]">
            {JSON.stringify(agentRun.output_summary, null, 2)}
          </pre>
        </div>
      )}

      {/* Key Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2.5 text-[13px]">
          <h2 className="text-[14px] font-semibold text-[#0F172A] pb-1 border-b border-[#F1F5F9]">Parties &amp; Value</h2>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Vendor:</span> <span className="font-medium text-[#0F172A] text-right">{contract.vendor_name || 'Null (Review)'}</span></div>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Customer:</span> <span className="font-medium text-[#0F172A] text-right">{contract.customer_name || 'Null (Review)'}</span></div>
          <div className="flex justify-between gap-2">
            <span className="text-[#64748B]">Value:</span>
            <span className="font-semibold text-[#0F172A] tabular-nums">
              {contract.contract_value != null ? `${contract.currency} ${Number(contract.contract_value).toLocaleString()}` : 'Null (Review)'}
            </span>
          </div>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Confidence:</span> <span className="font-semibold text-[#176B5E] tabular-nums">{Math.round((contract.extraction_confidence || 0) * 100)}%</span></div>
        </Card>

        <Card className="p-5 space-y-2.5 text-[13px]">
          <h2 className="text-[14px] font-semibold text-[#0F172A] pb-1 border-b border-[#F1F5F9]">Dates &amp; Payment Terms</h2>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Effective:</span> <span className="font-medium text-[#0F172A] tabular-nums">{contract.effective_date || 'Null'}</span></div>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Expiry:</span> <span className="font-medium text-[#0F172A] tabular-nums">{contract.expiry_date || 'Null'}</span></div>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Payment Terms:</span> <span className="font-medium text-[#0F172A]">{contract.payment_terms || 'Null'}</span></div>
          <div className="flex justify-between gap-2"><span className="text-[#64748B]">Billing Frequency:</span> <span className="font-medium text-[#0F172A]">{contract.billing_frequency || 'Null'}</span></div>
        </Card>

        <Card className="p-5 space-y-2.5 text-[13px]">
          <h2 className="text-[14px] font-semibold text-[#0F172A] pb-1 border-b border-[#F1F5F9]">Renewal &amp; Risk Matrix</h2>
          <div><span className="text-[#64748B]">Renewal:</span> <span className="text-[#0F172A]">{contract.renewal_terms || 'Not specified'}</span></div>
          <div><span className="text-[#64748B]">Late Penalty:</span> <span className="text-[#0F172A]">{contract.late_payment_penalties || 'Not specified'}</span></div>
          <div className="flex items-center gap-2 pt-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] text-[11px] font-semibold tabular-nums">
              {highRiskCount} High Risk
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A] text-[11px] font-semibold tabular-nums">
              {medRiskCount} Medium Risk
            </span>
          </div>
        </Card>
      </div>

      {/* Obligations */}
      <Card>
        <CardHeader title="Extracted Obligations" />
        <div className="p-5">
          {contract.obligations?.length ? (
            <ul className="list-disc pl-5 space-y-2 text-[13px] text-[#334155]">
              {contract.obligations.map((ob, idx) => (
                <li key={idx}>{ob}</li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-[#64748B]">No obligations extracted.</p>
          )}
        </div>
      </Card>

      {/* CUAD Clause Detections */}
      <Card>
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#176B5E]" />
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            CUAD Clause Extraction ({presentClauses.length} detected)
          </h2>
        </div>
        <div className="p-5">
          {presentClauses.length === 0 ? (
            <p className="text-[13px] text-[#64748B]">No CUAD clause spans attached to this synthetic/manual contract.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {presentClauses.map((cl, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[13px]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-semibold text-[#0F172A]">{cl.category}</span>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold border shrink-0 ${
                        cl.risk_level === 'high'
                          ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]'
                          : cl.risk_level === 'medium'
                          ? 'bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]'
                          : 'bg-[#E5F4F1] text-[#176B5E] border-[#BBE2DA]'
                      }`}
                    >
                      {cl.risk_level} risk • p.{cl.page_number || 1}
                    </span>
                  </div>
                  <p className="text-[#475569] text-[12px] leading-relaxed">{cl.extracted_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {editing && (
        <div className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#FFFFFF] rounded-xl max-w-md w-full p-6 space-y-4 border border-[#E2E8F0] shadow-2xl animate-modal-pop">
            <h2 className="text-[16px] font-semibold text-[#0F172A] border-b border-[#E2E8F0] pb-3">Edit Contract Terms</h2>
            <form onSubmit={handleSaveEdit} className="space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-[#475569] mb-1">Payment Terms</label>
                <input
                  type="text"
                  value={editForm.payment_terms}
                  onChange={(e) => setEditForm({ ...editForm, payment_terms: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#475569] mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editForm.expiry_date}
                  onChange={(e) => setEditForm({ ...editForm, expiry_date: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#475569] mb-1">Contract Value</label>
                <input
                  type="number"
                  value={editForm.contract_value}
                  onChange={(e) => setEditForm({ ...editForm, contract_value: e.target.value })}
                  className={INPUT_CLS}
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#475569] mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className={`${SELECT_CLS} w-full`}
                >
                  <option value="Active">Active</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
                <Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Save</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
