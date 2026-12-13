"""Commercial contracts CRUD, CUAD clause exploration, and search/filter endpoints."""
import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.schemas.contracts import ContractCreate, ContractUpdate
from app.utils.audit import log_audit_event

router = APIRouter(prefix="/contracts", tags=["Contracts"])


@router.post("", status_code=status.HTTP_201_CREATED)
def create_contract(
    payload: ContractCreate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    now = datetime.now(timezone.utc)
    cnt_id = f"cnt_{uuid.uuid4().hex[:10]}"

    doc = payload.model_dump()
    doc.update(
        {
            "id": cnt_id,
            "organization_id": org_id,
            "contract_number": doc.get("contract_number") or f"MSA-{uuid.uuid4().hex[:6].upper()}",
            "created_by": current_user["id"],
            "created_at": now,
            "updated_at": now,
        }
    )
    db.contracts.insert_one(doc.copy())
    doc.pop("_id", None)

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="CONTRACT_CREATED",
        entity_type="contract",
        entity_id=cnt_id,
    )
    return doc


@router.get("")
def list_contracts(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    query: Dict[str, Any] = {"organization_id": current_user["organization_id"]}
    if status_filter:
        query["status"] = status_filter
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"contract_number": {"$regex": search, "$options": "i"}},
            {"vendor_name": {"$regex": search, "$options": "i"}},
            {"customer_name": {"$regex": search, "$options": "i"}},
        ]

    total = db.contracts.count_documents(query)
    items = list(
        db.contracts.find(query, {"_id": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return {"total": total, "items": items}


@router.get("/cuad-catalog")
def get_cuad_catalog(current_user: Dict[str, Any] = Depends(get_current_user)):
    catalog_path = Path(__file__).resolve().parents[3] / "datasets" / "processed" / "cuad_clauses_catalog.json"
    if not catalog_path.exists():
        catalog_path = Path(__file__).resolve().parents[2] / "datasets" / "processed" / "cuad_clauses_catalog.json"
    if not catalog_path.exists():
        return {"total_categories": 0, "categories": [], "positive_contract_counts": {}}
    return json.loads(catalog_path.read_text(encoding="utf-8"))


@router.get("/{contract_id}")
def get_contract(
    contract_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    doc = db.contracts.find_one(
        {"id": contract_id, "organization_id": current_user["organization_id"]},
        {"_id": 0},
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Contract not found")
    return doc


@router.put("/{contract_id}")
def update_contract(
    contract_id: str,
    payload: ContractUpdate,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")
    updates["updated_at"] = datetime.now(timezone.utc)

    res = db.contracts.update_one(
        {"id": contract_id, "organization_id": org_id},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Contract not found")

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="CONTRACT_UPDATED",
        entity_type="contract",
        entity_id=contract_id,
        details=list(updates.keys()),
    )
    return db.contracts.find_one({"id": contract_id, "organization_id": org_id}, {"_id": 0})
