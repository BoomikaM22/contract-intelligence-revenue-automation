"""Purchase Orders CRUD endpoints."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.schemas.invoices import PurchaseOrderCreate
from app.services.invoice_service import compute_invoice_totals
from app.utils.audit import log_audit_event

router = APIRouter(prefix="/purchase-orders", tags=["Purchase Orders"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_purchase_order(
    payload: PurchaseOrderCreate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    now = datetime.now(timezone.utc)
    po_id = f"po_{uuid.uuid4().hex[:10]}"

    totals = compute_invoice_totals([it.model_dump() for it in payload.items], tax_rate=payload.tax_rate)
    doc = payload.model_dump()
    doc.update(
        {
            "id": po_id,
            "organization_id": org_id,
            "po_number": doc.get("po_number") or f"PO-{uuid.uuid4().hex[:6].upper()}",
            "items": totals["items"],
            "subtotal": totals["subtotal"],
            "tax_amount": totals["tax_amount"],
            "total_amount": totals["total_amount"],
            "created_by": current_user["id"],
            "created_at": now,
        }
    )
    db.purchase_orders.insert_one(doc.copy())
    doc.pop("_id", None)

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="PO_CREATED",
        entity_type="purchase_order",
        entity_id=po_id,
    )
    return doc


@router.get("")
def list_purchase_orders(
    search: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    query: Dict[str, Any] = {"organization_id": current_user["organization_id"]}
    if search:
        query["$or"] = [
            {"po_number": {"$regex": search, "$options": "i"}},
            {"vendor_name": {"$regex": search, "$options": "i"}},
            {"customer_name": {"$regex": search, "$options": "i"}},
        ]
    total = db.purchase_orders.count_documents(query)
    items = list(
        db.purchase_orders.find(query, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return {"total": total, "items": items}


@router.get("/{po_id}")
def get_purchase_order(po_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    doc = db.purchase_orders.find_one(
        {"id": po_id, "organization_id": current_user["organization_id"]},
        {"_id": 0},
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return doc
