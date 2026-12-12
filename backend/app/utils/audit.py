"""Audit logging and notification helpers."""
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from app.database.mongo import get_db


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def log_audit_event(
    organization_id: str,
    user_id: str,
    action: str,
    entity_type: str,
    entity_id: str,
    details: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    db = get_db()
    entry = {
        "id": f"aud_{uuid.uuid4().hex[:12]}",
        "organization_id": organization_id,
        "user_id": user_id,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "details": details or {},
        "timestamp": datetime.now(timezone.utc),
    }
    db.audit_logs.insert_one(entry.copy())
    return entry


def create_notification(
    organization_id: str,
    title: str,
    message: str,
    severity: str = "info",  # info | warning | critical | success
    category: str = "system",  # system | invoice | contract | payment | agent
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
) -> Dict[str, Any]:
    db = get_db()
    notif = {
        "id": f"ntf_{uuid.uuid4().hex[:12]}",
        "organization_id": organization_id,
        "title": title,
        "message": message,
        "severity": severity,
        "category": category,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc),
    }
    db.notifications.insert_one(notif.copy())
    return notif
