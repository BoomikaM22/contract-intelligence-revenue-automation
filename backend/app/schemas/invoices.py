"""Pydantic schemas for invoices, line items, purchase orders, and payments."""
from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


INVOICE_STATUSES = (
    "Draft",
    "Pending Approval",
    "Approved",
    "Sent",
    "Partially Paid",
    "Paid",
    "Overdue",
    "Disputed",
)


class InvoiceItemSchema(BaseModel):
    description: str = Field(..., min_length=1, max_length=300)
    quantity: float = Field(..., gt=0)
    unit_price: float = Field(..., ge=0)
    tax_rate: float = Field(default=0.0, ge=0, le=1.0)
    line_total: Optional[float] = None


class InvoiceCreate(BaseModel):
    invoice_number: Optional[str] = None
    vendor_id: Optional[str] = None
    vendor_name: str = Field(..., min_length=1, max_length=200)
    customer_id: Optional[str] = None
    customer_name: str = Field(..., min_length=1, max_length=200)
    contract_id: Optional[str] = None
    po_id: Optional[str] = None
    po_number: Optional[str] = None
    document_id: Optional[str] = None
    issue_date: str
    due_date: str
    currency: str = Field(default="USD", max_length=8)
    payment_terms: str = Field(default="Net 30", max_length=64)
    tax_rate: float = Field(default=0.08, ge=0, le=1.0)
    items: List[InvoiceItemSchema] = Field(..., min_length=1)
    notes: Optional[str] = None
    status: Literal[
        "Draft",
        "Pending Approval",
        "Approved",
        "Sent",
        "Partially Paid",
        "Paid",
        "Overdue",
        "Disputed",
    ] = "Pending Approval"
    is_synthetic: bool = False


class InvoiceUpdate(BaseModel):
    vendor_name: Optional[str] = None
    customer_name: Optional[str] = None
    contract_id: Optional[str] = None
    po_id: Optional[str] = None
    po_number: Optional[str] = None
    issue_date: Optional[str] = None
    due_date: Optional[str] = None
    currency: Optional[str] = None
    payment_terms: Optional[str] = None
    tax_rate: Optional[float] = Field(default=None, ge=0, le=1.0)
    items: Optional[List[InvoiceItemSchema]] = None
    notes: Optional[str] = None
    status: Optional[
        Literal[
            "Draft",
            "Pending Approval",
            "Approved",
            "Sent",
            "Partially Paid",
            "Paid",
            "Overdue",
            "Disputed",
        ]
    ] = None


class InvoiceApproveRequest(BaseModel):
    decision: Literal["approve", "reject"]
    comment: Optional[str] = None


class PurchaseOrderCreate(BaseModel):
    po_number: Optional[str] = None
    vendor_id: Optional[str] = None
    vendor_name: str = Field(..., min_length=1, max_length=200)
    customer_id: Optional[str] = None
    customer_name: str = Field(..., min_length=1, max_length=200)
    contract_id: Optional[str] = None
    issue_date: str
    expected_delivery_date: Optional[str] = None
    currency: str = Field(default="USD", max_length=8)
    tax_rate: float = Field(default=0.08, ge=0, le=1.0)
    items: List[InvoiceItemSchema] = Field(..., min_length=1)
    status: str = "Open"
    is_synthetic: bool = False


class PaymentCreate(BaseModel):
    invoice_id: str
    amount: float = Field(..., gt=0)
    payment_date: Optional[str] = None
    payment_method: Literal["ACH", "Wire", "Card", "Check", "Manual Record"] = "ACH"
    reference_number: Optional[str] = None
    notes: Optional[str] = None
    human_approved: bool = Field(
        default=True,
        description="Explicit human confirmation required before recording payment ledger entry.",
    )
