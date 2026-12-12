import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Bot, Edit3, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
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

  if (loading) return <div className="text-sm text-slate-500">Loading contract details...</div>;
  if (!contract) return <div className="text-sm text-rose-600">Contract not found.</div>;

  const presentClauses = (contract.clauses || []).filter((c) => c.present);
  const highRiskCount = presentClauses.filter((c) => c.risk_level === 'high').length;
  const medRiskCount = presentClauses.filter((c) => c.risk_level === 'medium').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link to="/contracts" className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Contracts
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{contract.contract_number}</h1>
            <StatusBadge status={contract.status} />
            {contract.needs_human_review && <StatusBadge status="Pending Approval" />}
          </div>
          <p className="text-sm text-slate-600 mt-1">{contract.title}</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <Edit3 className="w-4 h-4" /> Edit Terms
          </button>
          <button
            onClick={runAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium shadow-sm"
          >
            <Bot className="w-4 h-4" />
            {analyzing ? 'Analyzing...' : 'Run Contract Analysis Agent'}
          </button>
        </div>
      </div>

      {contract.missing_fields?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">Human Review Flagged — Missing Extracted Fields</div>
            <div className="text-xs mt-0.5">
              Fields kept <code>null</code> (never fabricated): {contract.missing_fields.join(', ')}
            </div>
          </div>
        </div>
      )}

      {agentRun && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 text-sm">
          <div className="font-semibold text-indigo-900">ContractAnalysisAgent Execution ({agentRun.id})</div>
          <pre className="mt-2 text-xs text-indigo-950 whitespace-pre-wrap overflow-x-auto">
            {JSON.stringify(agentRun.output_summary, null, 2)}
          </pre>
        </div>
      )}

      {/* Key Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">Parties &amp; Value</h2>
          <div><span className="text-slate-500">Vendor:</span> {contract.vendor_name || 'Null (Review)'}</div>
          <div><span className="text-slate-500">Customer:</span> {contract.customer_name || 'Null (Review)'}</div>
          <div>
            <span className="text-slate-500">Value:</span>{' '}
            {contract.contract_value != null ? `${contract.currency} ${Number(contract.contract_value).toLocaleString()}` : 'Null (Review)'}
          </div>
          <div><span className="text-slate-500">Confidence:</span> {Math.round((contract.extraction_confidence || 0) * 100)}%</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">Dates &amp; Payment Terms</h2>
          <div><span className="text-slate-500">Effective:</span> {contract.effective_date || 'Null'}</div>
          <div><span className="text-slate-500">Expiry:</span> {contract.expiry_date || 'Null'}</div>
          <div><span className="text-slate-500">Payment Terms:</span> {contract.payment_terms || 'Null'}</div>
          <div><span className="text-slate-500">Billing Frequency:</span> {contract.billing_frequency || 'Null'}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 text-sm shadow-sm">
          <h2 className="font-semibold text-slate-900">Renewal &amp; Risk Matrix</h2>
          <div><span className="text-slate-500">Renewal:</span> {contract.renewal_terms || 'Not specified'}</div>
          <div><span className="text-slate-500">Late Penalty:</span> {contract.late_payment_penalties || 'Not specified'}</div>
          <div className="flex items-center gap-2 pt-1">
            <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-xs font-medium">
              {highRiskCount} High Risk
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-medium">
              {medRiskCount} Medium Risk
            </span>
          </div>
        </div>
      </div>

      {/* Obligations */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-3">Extracted Obligations</h2>
        {contract.obligations?.length ? (
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
            {contract.obligations.map((ob, idx) => (
              <li key={idx}>{ob}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">No obligations extracted.</p>
        )}
      </div>

      {/* CUAD Clause Detections */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-indigo-600" />
          CUAD Clause Extraction ({presentClauses.length} detected)
        </h2>
        {presentClauses.length === 0 ? (
          <p className="text-sm text-slate-500">No CUAD clause spans attached to this synthetic/manual contract.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {presentClauses.map((cl, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-slate-900">{cl.category}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      cl.risk_level === 'high'
                        ? 'bg-rose-100 text-rose-800'
                        : cl.risk_level === 'medium'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-indigo-100 text-indigo-800'
                    }`}
                  >
                    {cl.risk_level} risk • p.{cl.page_number || 1}
                  </span>
                </div>
                <p className="text-slate-700 text-xs leading-relaxed">{cl.extracted_text}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Edit Contract Terms</h2>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Payment Terms</label>
                <input
                  type="text"
                  value={editForm.payment_terms}
                  onChange={(e) => setEditForm({ ...editForm, payment_terms: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Expiry Date</label>
                <input
                  type="date"
                  value={editForm.expiry_date}
                  onChange={(e) => setEditForm({ ...editForm, expiry_date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Contract Value</label>
                <input
                  type="number"
                  value={editForm.contract_value}
                  onChange={(e) => setEditForm({ ...editForm, contract_value: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-xl border">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-medium">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
