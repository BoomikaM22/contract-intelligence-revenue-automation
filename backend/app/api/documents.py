"""Document upload, ingestion, OCR, vector indexing, and lifecycle endpoints."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from starlette.concurrency import run_in_threadpool

from app.core.security import get_current_user, require_roles
from app.database.mongo import get_db
from app.rag.vector_store import get_vector_store
from app.services.document_processor import (
    chunk_document_pages,
    classify_document,
    extract_pages_from_bytes,
)
from app.services.extraction_service import (
    extract_contract_structured,
    extract_invoice_structured,
)
from app.services.storage_service import save_file_bytes, validate_upload
from app.utils.audit import create_notification, log_audit_event

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    doc_category: Optional[str] = Form(default=None),
    auto_extract: bool = Form(default=True),
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager", "analyst"])),
):
    content = await file.read()
    return await run_in_threadpool(
        _process_upload_sync,
        file,
        content,
        doc_category,
        auto_extract,
        current_user,
    )


def _process_upload_sync(
    file: UploadFile,
    content: bytes,
    doc_category: Optional[str],
    auto_extract: bool,
    current_user: Dict[str, Any],
) -> Dict[str, Any]:
    safe_name, file_ext, sha256 = validate_upload(file, content)
    org_id = current_user["organization_id"]

    storage_backend, storage_path = save_file_bytes(org_id, safe_name, content)
    pages, ocr_used = extract_pages_from_bytes(file_ext, content)
    full_text = "\n\n".join(p["text"] for p in pages if p.get("text"))
    detected_category = doc_category or classify_document(full_text, safe_name)

    chunks, injection_flagged = chunk_document_pages(pages)
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)

    vs = get_vector_store()
    chunk_count = vs.upsert_chunks(
        organization_id=org_id,
        document_id=doc_id,
        filename=safe_name,
        doc_category=detected_category,
        chunks=chunks,
    )

    doc_record = {
        "id": doc_id,
        "organization_id": org_id,
        "uploaded_by": current_user["id"],
        "filename": safe_name,
        "file_type": file_ext,
        "file_size_bytes": len(content),
        "sha256": sha256,
        "storage_backend": storage_backend,
        "storage_path": storage_path,
        "doc_category": detected_category,
        "page_count": len(pages),
        "ocr_used": ocr_used,
        "chunk_count": chunk_count,
        "prompt_injection_flagged": injection_flagged,
        "extracted_preview": full_text[:800],
        "full_text": full_text,
        "pages": pages,
        "created_at": now,
    }

    db = get_db()
    db.documents.insert_one(doc_record.copy())

    extracted_entity = None
    if auto_extract and detected_category == "contract" and full_text.strip():
        ext = extract_contract_structured(pages, filename=safe_name)
        cnt_id = f"cnt_{uuid.uuid4().hex[:10]}"
        contract_doc = {
            "id": cnt_id,
            "organization_id": org_id,
            "document_id": doc_id,
            "contract_number": ext.get("contract_number") or f"CNT-{uuid.uuid4().hex[:6].upper()}",
            "title": ext["title"],
            "customer_name": ext.get("customer_name"),
            "vendor_name": ext.get("vendor_name"),
            "effective_date": ext.get("effective_date"),
            "expiry_date": ext.get("expiry_date"),
            "contract_value": ext.get("contract_value"),
            "currency": ext.get("currency", "USD"),
            "payment_terms": ext.get("payment_terms"),
            "billing_frequency": ext.get("billing_frequency"),
            "renewal_terms": ext.get("renewal_terms"),
            "termination_clauses": ext.get("termination_clauses"),
            "late_payment_penalties": ext.get("late_payment_penalties"),
            "obligations": ext.get("obligations", []),
            "clauses": ext.get("clauses", []),
            "missing_fields": ext.get("missing_fields", []),
            "needs_human_review": ext.get("needs_human_review", True),
            "extraction_confidence": ext.get("extraction_confidence", 0.0),
            "evidence_references": ext.get("evidence_references", []),
            "status": "Active",
            "is_synthetic": False,
            "created_by": current_user["id"],
            "created_at": now,
            "updated_at": now,
        }
        db.contracts.insert_one(contract_doc.copy())
        contract_doc.pop("_id", None)
        extracted_entity = {"type": "contract", "record": contract_doc}

    elif auto_extract and detected_category == "invoice" and full_text.strip():
        ext_inv = extract_invoice_structured(pages, filename=safe_name)
        extracted_entity = {"type": "invoice_extraction", "fields": ext_inv}

    if injection_flagged:
        create_notification(
            organization_id=org_id,
            title=f"Prompt-injection directive sanitized in {safe_name}",
            message="Untrusted instruction text was neutralized during document ingestion.",
            severity="warning",
            category="system",
            entity_type="document",
            entity_id=doc_id,
        )

    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="DOCUMENT_UPLOADED",
        entity_type="document",
        entity_id=doc_id,
        details={"filename": safe_name, "category": detected_category, "chunks": chunk_count},
    )

    resp = {k: v for k, v in doc_record.items() if k not in ("full_text", "pages", "_id")}
    resp["extracted_entity"] = extracted_entity
    return resp


@router.get("")
def list_documents(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    query: Dict[str, Any] = {"organization_id": current_user["organization_id"]}
    if category:
        query["doc_category"] = category
    if search:
        query["filename"] = {"$regex": search, "$options": "i"}

    total = db.documents.count_documents(query)
    items = list(
        db.documents.find(query, {"_id": 0, "full_text": 0, "pages": 0})
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )
    return {"total": total, "items": items}


@router.get("/{document_id}")
def get_document(
    document_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    doc = db.documents.find_one(
        {"id": document_id, "organization_id": current_user["organization_id"]},
        {"_id": 0},
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{document_id}")
def delete_document(
    document_id: str,
    current_user: Dict[str, Any] = Depends(require_roles(["admin", "finance_manager"])),
):
    db = get_db()
    org_id = current_user["organization_id"]
    res = db.documents.delete_one({"id": document_id, "organization_id": org_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")

    get_vector_store().delete_document(org_id, document_id)
    log_audit_event(
        organization_id=org_id,
        user_id=current_user["id"],
        action="DOCUMENT_DELETED",
        entity_type="document",
        entity_id=document_id,
    )
    return {"deleted": True, "id": document_id}
