"""AI endpoints: RAG document chatbot, contract analysis agent, invoice processing agent, and workflow orchestrator."""
from typing import Any, Dict

from fastapi import APIRouter, Depends, Query

from app.agents.agents import (
    ContractAnalysisAgent,
    InvoiceProcessingAgent,
    WorkflowOrchestrator,
)
from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.rag.rag_pipeline import answer_question_with_rag
from app.schemas.ai import (
    AgentWorkflowRequest,
    AnalyzeContractRequest,
    ChatRequest,
    ChatResponse,
    ProcessInvoiceRequest,
)

router = APIRouter(prefix="/ai", tags=["AI, RAG & Agents"])


@router.post("/chat", response_model=ChatResponse)
def rag_chat(
    payload: ChatRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    res = answer_question_with_rag(
        organization_id=current_user["organization_id"],
        question=payload.question,
        document_id=payload.document_id,
        doc_category=payload.doc_category,
        top_k=payload.top_k,
    )
    return ChatResponse(**res)


@router.post("/analyze-contract")
def analyze_contract(
    payload: AnalyzeContractRequest,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    agent = ContractAnalysisAgent()
    return agent.run(
        organization_id=current_user["organization_id"],
        user_id=current_user["id"],
        text=payload.text,
        document_id=payload.document_id,
        contract_id=payload.contract_id,
    )


@router.post("/process-invoice")
def process_invoice(
    payload: ProcessInvoiceRequest,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    agent = InvoiceProcessingAgent()
    return agent.run(
        organization_id=current_user["organization_id"],
        user_id=current_user["id"],
        invoice_id=payload.invoice_id,
        document_id=payload.document_id,
        text=payload.text,
    )


@router.post("/agent-workflow")
def run_agent_workflow(
    payload: AgentWorkflowRequest,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    orchestrator = WorkflowOrchestrator()
    return orchestrator.run_workflow(
        organization_id=current_user["organization_id"],
        user_id=current_user["id"],
        workflow_type=payload.workflow_type,
        document_id=payload.document_id,
        contract_id=payload.contract_id,
        invoice_id=payload.invoice_id,
        query=payload.query,
    )


@router.get("/executions")
def list_agent_executions(
    limit: int = Query(default=40, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    items = list(
        db.agent_executions.find({"organization_id": current_user["organization_id"]}, {"_id": 0})
        .sort("created_at", -1)
        .limit(limit)
    )
    return {"total": len(items), "items": items}
