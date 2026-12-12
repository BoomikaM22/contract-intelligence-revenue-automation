"""Payment monitoring and human-approved payment ledger recording endpoints."""
import uuid
from datetime import date, datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.database.sql_ledger import record_ledger_entry
from app.schemas.invoices import PaymentCreate
from app.utils.audit import create_notification, log_audit_event

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("", status_code=status.HTTP_201_CREATED)
def record_payment(
    payload: PaymentCreate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager"])),
):
    if not payload.human_approved:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Human approval confirmation is strictly required before recording payments.",
        )

    db = get_db()
    org_id = current_user["organization_id"]
    inv = db.invoices.find_one({"id": payload.invoice_id, "organization_id": org_id}, {"_id": 0})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if inv.get("status") in ("Draft", "Disputed"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot record payment on invoice in '{inv.get('status')}' status. Approve or resolve discrepancies first.",
        )

    current_balance = float(inv.get("balance_due", inv.get("total_amount", 0.0)))
    if payload.amount > current_balance + 0.01:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Payment amount (${payload.amount:,.2f}) exceeds remaining balance (${current_balance:,.2f}).",
        )

    new_paid = round(float(inv.get("paid_amount", 0.0)) + float(payload.amount), 2)
    total_amount = float(inv.get("total_amount", 0.0))
    new_balance = round(max(0.0, total_amount - new_paid), 2)
    new_status = "Paid" if new_balance <= 0.01 else "Partially Paid"

    now = datetime.now(timezone.utc)
    pay_id = f"pay_{uuid.uuid4().hex[:10]}"
    pay_doc = {
        "id": pay_id,
        "organization_id": org_id,
        "invoice_id": inv["id"],
        "invoice_number": inv["invoice_number"],
        "vendor_id": inv.get("vendor_id"),
        "customer_id": inv.get("customer_id"),
        "amount": round(float(payload.amount), 2),
        "currency": inv.get("currency", "USD"),
        "payment_date": payload.payment_date or date.today().isoformat(),
        "payment_method": payload.payment_method,
        "reference_number": payload.reference_number or f"REF-{uuid.uuid4().hex[:8].upper()}",
        "notes": payload.notes,
        "human_approved": True,
        "recorded_by": current_user["id"],
        "created_at": now,
    }
    db.payments.insert_one(pay_doc.copy())

    db.invoices.update_one(
        {"id": inv["id"], "organization_id": org_id},
        {
            "$set": {
                "paid_amount": new_paid,
                "balance_due": new_balance,
                "status": new_status,
                "updated_at": now,
            }
        },
    )

    record_ledger_entry(
        organization_id=org_id,
        invoice_id=inv["id"],
        invoice_number=inv["invoice_number"],
        entry_type="PAYMENT_RECORDED",
        amount=payload.amount,
        currency=inv.get("currency", "USD"),
        balance_after=new_balance,
        recorded_by=current_user["id"],
        reference=pay_doc["reference_number"],
    )

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="PAYMENT_RECORDED",
        entity_type="payment",
        entity_id=pay_id,
        details={"invoice_id": inv["id"], "amount": payload.amount, "new_status": new_status},
    )
    create_notification(
        organization_id=org_id,
        title=f"Payment recorded for {inv['invoice_number']}",
        message=f"Recorded {inv.get('currency', 'USD')} {payload.amount:,.2f}. New status: {new_status}.",
        severity="success",
        category="payment",
        entity_type="invoice",
        entity_id=inv["id"],
    )

    pay_doc.pop("_id", None)
    return pay_doc


@router.get("")
def list_payments(
    invoice_id: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    query: Dict[str, Any] = {"organization_id": current_user["organization_id"]}
    if invoice_id:
        query["invoice_id"] = invoice_id

    total = db.payments.count_documents(query)
    items = list(
        db.payments.find(query, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return {"total": total, "items": items}
