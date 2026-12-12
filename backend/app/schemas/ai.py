"""Pydantic schemas for RAG chat, AI agents, and workflow orchestration."""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=2000)
    document_id: Optional[str] = None
    doc_category: Optional[str] = None
    top_k: int = Field(default=5, ge=1, le=15)


class Citation(BaseModel):
    document_id: str
    filename: str
    page_number: Optional[int] = None
    chunk_index: int
    score: float
    excerpt: str


class ChatResponse(BaseModel):
    answer: str
    grounded: bool
    citations: List[Citation]
    provider: str
    confidence: float


class AnalyzeContractRequest(BaseModel):
    document_id: Optional[str] = None
    contract_id: Optional[str] = None
    text: Optional[str] = None


class ProcessInvoiceRequest(BaseModel):
    document_id: Optional[str] = None
    invoice_id: Optional[str] = None
    text: Optional[str] = None


class AgentWorkflowRequest(BaseModel):
    workflow_type: str = Field(
        default="full_revenue_pipeline",
        description="full_revenue_pipeline | contract_analysis | invoice_validation | payment_monitoring | bi_report",
    )
    document_id: Optional[str] = None
    contract_id: Optional[str] = None
    invoice_id: Optional[str] = None
    query: Optional[str] = None
