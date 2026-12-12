"""Invoice lifecycle, deterministic calculations, PO matching, duplicate/anomaly detection, PDF export, and human approval."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.database.sql_ledger import record_ledger_entry
from app.schemas.invoices import InvoiceApproveRequest, InvoiceCreate, InvoiceUpdate
from app.services.invoice_service import (
    compute_invoice_totals,
    detect_duplicate_and_anomaly,
    evaluate_detection_metrics,
    generate_invoice_pdf,
    match_invoice_to_po,
)
from app.utils.audit import create_notification, log_audit_event

router = APIRouter(prefix="/invoices", tags=["Invoices"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_invoice(
    payload: InvoiceCreate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    now = datetime.now(timezone.utc)
    inv_id = f"inv_{uuid.uuid4().hex[:10]}"
    inv_number = payload.invoice_number or f"INV-{uuid.uuid4().hex[:6].upper()}"

    totals = compute_invoice_totals(
        [it.model_dump() for it in payload.items],
        tax_rate=payload.tax_rate,
        paid_amount=0.0,
    )

    doc = payload.model_dump()
    doc.update(
        {
            "id": inv_id,
            "organization_id": org_id,
            "invoice_number": inv_number,
            "items": totals["items"],
            "subtotal": totals["subtotal"],
            "tax_amount": totals["tax_amount"],
            "total_amount": totals["total_amount"],
            "paid_amount": totals["paid_amount"],
            "balance_due": totals["balance_due"],
            "created_by": current_user["id"],
            "created_at": now,
            "updated_at": now,
        }
    )

    # Automatic PO Matching
    po = None
    if doc.get("po_id"):
        po = db.purchase_orders.find_one({"id": doc["po_id"], "organization_id": org_id}, {"_id": 0})
    elif doc.get("po_number"):
        po = db.purchase_orders.find_one({"po_number": doc["po_number"], "organization_id": org_id}, {"_id": 0})
    po_match = match_invoice_to_po(doc, po)
    doc["po_match_status"] = po_match["match_status"]
    doc["po_discrepancies"] = po_match["discrepancies"]

    # Automatic Duplicate & Anomaly Detection
    existing = list(db.invoices.find({"organization_id": org_id}, {"_id": 0}))
    dup_report = detect_duplicate_and_anomaly(doc, existing)
    doc["duplicate_status"] = dup_report["duplicate_status"]
    doc["anomaly_flagged"] = dup_report["anomaly_flagged"]
    doc["anomaly_score"] = dup_report["anomaly_score"]

    if dup_report["duplicate_status"] != "NONE" or po_match["match_status"] == "MISMATCH":
        if doc["status"] not in ("Draft",):
            doc["status"] = "Disputed"
        create_notification(
            organization_id=org_id,
            title=f"Validation alert on {inv_number}",
            message=f"PO: {po_match['match_status']} | Duplicate: {dup_report['duplicate_status']} | Anomaly: {dup_report['anomaly_flagged']}",
            severity="warning",
            category="invoice",
            entity_type="invoice",
            entity_id=inv_id,
        )

    db.invoices.insert_one(doc.copy())
    record_ledger_entry(
        organization_id=org_id,
        invoice_id=inv_id,
        invoice_number=inv_number,
        entry_type="INVOICE_ISSUED",
        amount=totals["total_amount"],
        currency=doc.get("currency", "USD"),
        balance_after=totals["balance_due"],
        recorded_by=current_user["id"],
        reference=doc.get("po_number"),
    )

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="INVOICE_CREATED",
        entity_type="invoice",
        entity_id=inv_id,
        details={"total": totals["total_amount"], "po_match": po_match["match_status"], "dup": dup_report["duplicate_status"]},
    )

    doc.pop("_id", None)
    return doc


@router.get("")
def list_invoices(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    discrepancy_only: bool = Query(default=False),
    search: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    query: Dict[str, Any] = {"organization_id": current_user["organization_id"]}
    if status_filter:
        query["status"] = status_filter
    if discrepancy_only:
        query["$or"] = [
            {"po_match_status": {"$in": ["MISMATCH", "MISSING_PO", "PARTIAL_MATCH"]}},
            {"duplicate_status": {"$in": ["CONFIRMED_DUPLICATE", "POTENTIAL_DUPLICATE"]}},
            {"anomaly_flagged": True},
        ]
    if search:
        search_clause = [
            {"invoice_number": {"$regex": search, "$options": "i"}},
            {"vendor_name": {"$regex": search, "$options": "i"}},
            {"customer_name": {"$regex": search, "$options": "i"}},
            {"po_number": {"$regex": search, "$options": "i"}},
        ]
        if "$or" in query:
            query = {"$and": [query, {"$or": search_clause}]}
        else:
            query["$or"] = search_clause

    total = db.invoices.count_documents(query)
    items = list(
        db.invoices.find(query, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return {"total": total, "items": items}


@router.get("/detection-metrics")
def get_duplicate_detection_metrics(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Evaluate duplicate & discrepancy detection precision, recall, and F1-score against labeled records."""
    db = get_db()
    invoices = list(db.invoices.find({"organization_id": current_user["organization_id"]}, {"_id": 0}))
    labeled = [inv for inv in invoices if inv.get("scenario_label")]
    if not labeled:
        return {"evaluated_count": 0, "precision": 0.0, "recall": 0.0, "f1_score": 0.0}

    y_true = []
    y_pred = []
    for idx, inv in enumerate(labeled):
        is_true_dup = 1 if inv.get("scenario_label") == "duplicate_invoice" else 0
        # Evaluate sequentially in arrival order against previously ingested invoices
        report = detect_duplicate_and_anomaly(inv, labeled[:idx], run_anomaly_model=False)
        is_pred_dup = 1 if report["duplicate_status"] in ("CONFIRMED_DUPLICATE", "POTENTIAL_DUPLICATE") else 0
        y_true.append(is_true_dup)
        y_pred.append(is_pred_dup)

    metrics = evaluate_detection_metrics(y_true, y_pred)
    metrics["evaluated_count"] = len(labeled)
    return metrics


@router.get("/{invoice_id}")
def get_invoice(invoice_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    doc = db.invoices.find_one(
        {"id": invoice_id, "organization_id": current_user["organization_id"]},
        {"_id": 0},
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return doc


@router.get("/{invoice_id}/three-way-match")
def get_invoice_three_way_match(invoice_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    """Return linked Contract, Purchase Order, Invoice, and Payment history for 3-way visual reconciliation."""
    db = get_db()
    org_id = current_user["organization_id"]
    inv = db.invoices.find_one({"id": invoice_id, "organization_id": org_id}, {"_id": 0})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    po = None
    if inv.get("po_id"):
        po = db.purchase_orders.find_one({"id": inv["po_id"], "organization_id": org_id}, {"_id": 0})
    elif inv.get("po_number"):
        po = db.purchase_orders.find_one({"po_number": inv["po_number"], "organization_id": org_id}, {"_id": 0})

    contract = None
    if inv.get("contract_id"):
        contract = db.contracts.find_one({"id": inv["contract_id"], "organization_id": org_id}, {"_id": 0})

    payments = list(
        db.payments.find({"invoice_id": invoice_id, "organization_id": org_id}, {"_id": 0})
        .sort("payment_date", -1)
    )
    return {
        "invoice": inv,
        "purchase_order": po,
        "contract": contract,
        "payments": payments,
    }


@router.put("/{invoice_id}")
def update_invoice(
    invoice_id: str,
    payload: InvoiceUpdate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    existing = db.invoices.find_one({"id": invoice_id, "organization_id": org_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Invoice not found")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    items_for_calc = updates.get("items") or existing["items"]
    tax_rate = updates.get("tax_rate") if "tax_rate" in updates else existing.get("tax_rate", 0.08)
    totals = compute_invoice_totals(items_for_calc, tax_rate=tax_rate, paid_amount=existing.get("paid_amount", 0.0))

    updates.update(
        {
            "items": totals["items"],
            "subtotal": totals["subtotal"],
            "tax_amount": totals["tax_amount"],
            "total_amount": totals["total_amount"],
            "balance_due": totals["balance_due"],
            "updated_at": datetime.now(timezone.utc),
        }
    )

    merged = {**existing, **updates}
    po = None
    if merged.get("po_id"):
        po = db.purchase_orders.find_one({"id": merged["po_id"], "organization_id": org_id}, {"_id": 0})
    elif merged.get("po_number"):
        po = db.purchase_orders.find_one({"po_number": merged["po_number"], "organization_id": org_id}, {"_id": 0})
    po_match = match_invoice_to_po(merged, po)
    updates["po_match_status"] = po_match["match_status"]
    updates["po_discrepancies"] = po_match["discrepancies"]

    db.invoices.update_one({"id": invoice_id, "organization_id": org_id}, {"$set": updates})
    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="INVOICE_UPDATED",
        entity_type="invoice",
        entity_id=invoice_id,
    )
    return db.invoices.find_one({"id": invoice_id, "organization_id": org_id}, {"_id": 0})


@router.post("/{invoice_id}/approve")
def approve_or_reject_invoice(
    invoice_id: str,
    payload: InvoiceApproveRequest,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    inv = db.invoices.find_one({"id": invoice_id, "organization_id": org_id}, {"_id": 0})
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")

    new_status = "Approved" if payload.decision == "approve" else "Disputed"
    now = datetime.now(timezone.utc)
    db.invoices.update_one(
        {"id": invoice_id, "organization_id": org_id},
        {
            "$set": {
                "status": new_status,
                "approved_by": current_user["id"],
                "approval_comment": payload.comment,
                "approved_at": now,
                "updated_at": now,
            }
        },
    )
    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action=f"INVOICE_{payload.decision.upper()}D",
        entity_type="invoice",
        entity_id=invoice_id,
        details={"comment": payload.comment},
    )
    create_notification(
        organization_id=org_id,
        title=f"Invoice {inv['invoice_number']} {new_status}",
        message=f"Decision recorded by {current_user['full_name']}.",
        severity="success" if new_status == "Approved" else "warning",
        category="invoice",
        entity_type="invoice",
        entity_id=invoice_id,
    )
    return db.invoices.find_one({"id": invoice_id, "organization_id": org_id}, {"_id": 0})


@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(invoice_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    inv = db.invoices.find_one(
        {"id": invoice_id, "organization_id": current_user["organization_id"]},
        {"_id": 0},
    )
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    pdf_bytes = generate_invoice_pdf(inv)
    filename = f"{inv.get('invoice_number', invoice_id)}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
