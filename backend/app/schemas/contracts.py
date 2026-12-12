"""Pydantic schemas for documents, contracts, and clause extractions."""
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DocumentResponse(BaseModel):
    id: str
    organization_id: str
    uploaded_by: str
    filename: str
    file_type: str
    file_size_bytes: int
    sha256: str
    storage_backend: str
    storage_path: str
    doc_category: str  # contract | invoice | purchase_order | receipt | other
    page_count: int
    ocr_used: bool = False
    chunk_count: int = 0
    prompt_injection_flagged: bool = False
    extracted_preview: Optional[str] = None
    created_at: datetime


class ClauseItem(BaseModel):
    category: str
    present: bool
    extracted_text: Optional[str] = None
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    page_number: Optional[int] = None
    risk_level: str = "low"  # low | medium | high


class ContractCreate(BaseModel):
    contract_number: Optional[str] = None
    title: str = Field(..., min_length=2, max_length=255)
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    vendor_id: Optional[str] = None
    vendor_name: Optional[str] = None
    document_id: Optional[str] = None
    effective_date: Optional[str] = None
    expiry_date: Optional[str] = None
    contract_value: Optional[float] = Field(default=None, ge=0)
    currency: str = Field(default="USD", max_length=8)
    payment_terms: Optional[str] = None
    billing_frequency: Optional[str] = None
    renewal_terms: Optional[str] = None
    termination_clauses: Optional[str] = None
    late_payment_penalties: Optional[str] = None
    obligations: List[str] = Field(default_factory=list)
    clauses: List[ClauseItem] = Field(default_factory=list)
    status: str = "Active"
    needs_human_review: bool = False
    extraction_confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    evidence_references: List[Dict[str, Any]] = Field(default_factory=list)
    is_synthetic: bool = False


class ContractUpdate(BaseModel):
    title: Optional[str] = None
    customer_name: Optional[str] = None
    vendor_name: Optional[str] = None
    effective_date: Optional[str] = None
    expiry_date: Optional[str] = None
    contract_value: Optional[float] = Field(default=None, ge=0)
    currency: Optional[str] = None
    payment_terms: Optional[str] = None
    billing_frequency: Optional[str] = None
    renewal_terms: Optional[str] = None
    termination_clauses: Optional[str] = None
    late_payment_penalties: Optional[str] = None
    obligations: Optional[List[str]] = None
    status: Optional[str] = None
    needs_human_review: Optional[bool] = None
