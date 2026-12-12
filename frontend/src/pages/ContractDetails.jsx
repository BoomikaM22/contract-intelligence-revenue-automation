import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function ContractDetails() {
  const { id } = useParams();
  const [contract, setContract] = useState(null);
  const [agentRun, setAgentRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    api
      .get(`/contracts/${id}`)
      .then((res) => setContract(res.data))
      .finally(() => setLoading(false));
  }, [id]);

  const runAnalysis = async () => {
    setAnalyzing(true);
    try {
      const res = await api.post('/ai/analyze-contract', { contract_id: id });
      setAgentRun(res.data);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Loading contract details...</div>;
  if (!contract) return <div className="text-sm text-rose-600">Contract not found.</div>;

  const presentClauses = (contract.clauses || []).filter((c) => c.present);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Link to="/contracts" className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Contracts
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{contract.contract_number}</h1>
            <StatusBadge status={contract.status} />
            {contract.needs_human_review && <StatusBadge status="Pending Approval" />}
          </div>
          <p className="text-sm text-slate-600 mt-1">{contract.title}</p>
        </div>

        <button
          onClick={runAnalysis}
          disabled={analyzing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          <Bot className="w-4 h-4" />
          {analyzing ? 'Analyzing...' : 'Run Contract Analysis Agent'}
        </button>
      </div>

      {agentRun && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 text-sm">
          <div className="font-semibold text-indigo-900">ContractAnalysisAgent Execution ({agentRun.id})</div>
          <pre className="mt-2 text-xs text-indigo-950 whitespace-pre-wrap overflow-x-auto">
            {JSON.stringify(agentRun.output_summary, null, 2)}
          </pre>
        </div>
      )}

      {/* Key Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-slate-900">Parties &amp; Value</h2>
          <div><span className="text-slate-500">Vendor:</span> {contract.vendor_name || 'Null (Review)'}</div>
          <div><span className="text-slate-500">Customer:</span> {contract.customer_name || 'Null (Review)'}</div>
          <div>
            <span className="text-slate-500">Value:</span>{' '}
            {contract.contract_value != null ? `${contract.currency} ${Number(contract.contract_value).toLocaleString()}` : 'Null (Review)'}
          </div>
          <div><span className="text-slate-500">Confidence:</span> {Math.round((contract.extraction_confidence || 0) * 100)}%</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-slate-900">Dates &amp; Payment Terms</h2>
          <div><span className="text-slate-500">Effective:</span> {contract.effective_date || 'Null'}</div>
          <div><span className="text-slate-500">Expiry:</span> {contract.expiry_date || 'Null'}</div>
          <div><span className="text-slate-500">Payment Terms:</span> {contract.payment_terms || 'Null'}</div>
          <div><span className="text-slate-500">Billing Frequency:</span> {contract.billing_frequency || 'Null'}</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
          <h2 className="font-semibold text-slate-900">Renewal &amp; Penalties</h2>
          <div><span className="text-slate-500">Renewal:</span> {contract.renewal_terms || 'Not specified'}</div>
          <div><span className="text-slate-500">Termination:</span> {contract.termination_clauses || 'Not specified'}</div>
          <div><span className="text-slate-500">Late Penalty:</span> {contract.late_payment_penalties || 'Not specified'}</div>
        </div>
      </div>

      {/* Obligations */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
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
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h2 className="font-semibold text-slate-900 mb-3">
          CUAD Clause Extraction ({presentClauses.length} detected)
        </h2>
        {presentClauses.length === 0 ? (
          <p className="text-sm text-slate-500">No CUAD clause spans attached to this synthetic/manual contract.</p>
        ) : (
          <div className="space-y-3">
            {presentClauses.map((cl, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-slate-900">{cl.category}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    Risk: {cl.risk_level} • p.{cl.page_number || 1}
                  </span>
                </div>
                <p className="text-slate-700 text-xs">{cl.extracted_text}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
