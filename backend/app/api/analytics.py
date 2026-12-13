"""Financial analytics, dashboard metrics, global search, notifications, and audit-log endpoints."""
from collections import defaultdict
from datetime import date
from typing import Any, Dict

from fastapi import APIRouter, Depends, Query

from app.core.security import get_current_user
from app.database.mongo import get_db

router = APIRouter(tags=["Analytics & Governance"])


@router.get("/analytics/dashboard")
def get_dashboard_stats(current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    org_id = current_user["organization_id"]

    contracts = list(db.contracts.find({"organization_id": org_id}, {"_id": 0}))
    invoices = list(db.invoices.find({"organization_id": org_id}, {"_id": 0}))

    total_contracts = len(contracts)
    active_contracts = sum(1 for c in contracts if c.get("status") in ("Active", "Expiring Soon"))
    expiring_contracts = sum(1 for c in contracts if c.get("status") == "Expiring Soon")

    total_invoices = len(invoices)
    total_revenue = round(sum(float(i.get("total_amount", 0.0)) for i in invoices), 2)
    collected_revenue = round(sum(float(i.get("paid_amount", 0.0)) for i in invoices), 2)
    outstanding_revenue = round(sum(float(i.get("balance_due", 0.0)) for i in invoices), 2)
    overdue_invoices = sum(1 for i in invoices if i.get("status") == "Overdue")
    pending_approvals = sum(
        1
        for i in invoices
        if i.get("status") in ("Pending Approval", "Disputed")
        or i.get("po_match_status") in ("MISMATCH", "MISSING_PO")
        or i.get("duplicate_status") in ("CONFIRMED_DUPLICATE", "POTENTIAL_DUPLICATE")
    )
    collection_rate = round((collected_revenue / total_revenue) * 100, 2) if total_revenue > 0 else 0.0

    status_counts: Dict[str, int] = defaultdict(int)
    status_amounts: Dict[str, float] = defaultdict(float)
    monthly_map: Dict[str, Dict[str, float]] = {}
    aging = {
        "Current": {"bucket": "Current", "count": 0, "amount": 0.0},
        "1-30d Overdue": {"bucket": "1-30d Overdue", "count": 0, "amount": 0.0},
        "31-60d Overdue": {"bucket": "31-60d Overdue", "count": 0, "amount": 0.0},
        "60+d Overdue": {"bucket": "60+d Overdue", "count": 0, "amount": 0.0},
    }
    today = date.today()

    for inv in invoices:
        st = inv.get("status", "Draft")
        amt = float(inv.get("total_amount", 0.0))
        paid = float(inv.get("paid_amount", 0.0))
        status_counts[st] += 1
        status_amounts[st] = round(status_amounts[st] + amt, 2)
        month = (inv.get("issue_date") or "2026-01")[:7]
        if month not in monthly_map:
            monthly_map[month] = {"month": month, "billed": 0.0, "collected": 0.0, "outstanding": 0.0, "collection_rate": 0.0}
        monthly_map[month]["billed"] = round(monthly_map[month]["billed"] + amt, 2)
        monthly_map[month]["collected"] = round(monthly_map[month]["collected"] + paid, 2)
        monthly_map[month]["outstanding"] = round(max(0.0, monthly_map[month]["billed"] - monthly_map[month]["collected"]), 2)
        monthly_map[month]["collection_rate"] = (
            round((monthly_map[month]["collected"] / monthly_map[month]["billed"]) * 100, 1)
            if monthly_map[month]["billed"] > 0
            else 0.0
        )

        bal = float(inv.get("balance_due", 0.0))
        if bal > 0 and inv.get("status") != "Paid":
            due_str = (inv.get("due_date") or "")[:10]
            days_past = 0
            if due_str:
                try:
                    days_past = (today - date.fromisoformat(due_str)).days
                except ValueError:
                    days_past = 0
            if days_past <= 0:
                bkey = "Current"
            elif days_past <= 30:
                bkey = "1-30d Overdue"
            elif days_past <= 60:
                bkey = "31-60d Overdue"
            else:
                bkey = "60+d Overdue"
            aging[bkey]["count"] += 1
            aging[bkey]["amount"] = round(aging[bkey]["amount"] + bal, 2)

    monthly_revenue = [monthly_map[k] for k in sorted(monthly_map.keys())]
    status_distribution = [
        {"status": k, "count": v, "amount": status_amounts[k]}
        for k, v in sorted(status_counts.items())
    ]
    expiring_list = sorted(
        [
            {
                "id": c["id"],
                "contract_number": c.get("contract_number"),
                "vendor_name": c.get("vendor_name"),
                "customer_name": c.get("customer_name"),
                "expiry_date": c.get("expiry_date"),
                "contract_value": c.get("contract_value"),
                "currency": c.get("currency", "USD"),
            }
            for c in contracts
            if c.get("status") == "Expiring Soon"
        ],
        key=lambda x: x.get("expiry_date") or "9999-12-31",
    )[:5]

    recent_audit = list(
        db.audit_logs.find({"organization_id": org_id}, {"_id": 0})
        .sort("timestamp", -1)
        .limit(6)
    )

    return {
        "total_contracts": total_contracts,
        "active_contracts": active_contracts,
        "expiring_contracts": expiring_contracts,
        "total_invoices": total_invoices,
        "total_revenue": total_revenue,
        "collected_revenue": collected_revenue,
        "outstanding_revenue": outstanding_revenue,
        "overdue_invoices": overdue_invoices,
        "pending_approvals": pending_approvals,
        "payment_collection_rate": collection_rate,
        "monthly_revenue": monthly_revenue,
        "invoice_status_distribution": status_distribution,
        "aging_buckets": list(aging.values()),
        "expiring_contracts_list": expiring_list,
        "recent_activity": recent_audit,
    }


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=1, max_length=100),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """Unified search across contracts, invoices, purchase orders, and documents."""
    db = get_db()
    org_id = current_user["organization_id"]
    regex = {"$regex": q.strip(), "$options": "i"}

    contracts = list(
        db.contracts.find(
            {
                "organization_id": org_id,
                "$or": [{"contract_number": regex}, {"title": regex}, {"vendor_name": regex}, {"customer_name": regex}],
            },
            {"_id": 0, "id": 1, "contract_number": 1, "title": 1, "vendor_name": 1, "status": 1},
        ).limit(5)
    )
    invoices = list(
        db.invoices.find(
            {
                "organization_id": org_id,
                "$or": [{"invoice_number": regex}, {"vendor_name": regex}, {"customer_name": regex}, {"po_number": regex}],
            },
            {"_id": 0, "id": 1, "invoice_number": 1, "vendor_name": 1, "total_amount": 1, "status": 1},
        ).limit(5)
    )
    purchase_orders = list(
        db.purchase_orders.find(
            {
                "organization_id": org_id,
                "$or": [{"po_number": regex}, {"vendor_name": regex}, {"customer_name": regex}],
            },
            {"_id": 0, "id": 1, "po_number": 1, "vendor_name": 1, "total_amount": 1},
        ).limit(5)
    )
    documents = list(
        db.documents.find(
            {"organization_id": org_id, "filename": regex},
            {"_id": 0, "id": 1, "filename": 1, "doc_category": 1},
        ).limit(5)
    )

    return {
        "contracts": contracts,
        "invoices": invoices,
        "purchase_orders": purchase_orders,
        "documents": documents,
    }


@router.get("/analytics/revenue")
def get_revenue_analytics(current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    org_id = current_user["organization_id"]
    invoices = list(db.invoices.find({"organization_id": org_id}, {"_id": 0}))

    by_vendor: Dict[str, float] = defaultdict(float)
    by_month: Dict[str, Dict[str, float]] = {}

    for inv in invoices:
        vendor = inv.get("vendor_name") or "Unknown"
        by_vendor[vendor] += float(inv.get("total_amount", 0.0))
        month = (inv.get("issue_date") or "2026-01")[:7]
        if month not in by_month:
            by_month[month] = {"month": month, "billed": 0.0, "collected": 0.0, "outstanding": 0.0}
        by_month[month]["billed"] = round(by_month[month]["billed"] + float(inv.get("total_amount", 0.0)), 2)
        by_month[month]["collected"] = round(by_month[month]["collected"] + float(inv.get("paid_amount", 0.0)), 2)
        by_month[month]["outstanding"] = round(by_month[month]["outstanding"] + float(inv.get("balance_due", 0.0)), 2)

    top_vendors = [
        {"vendor": k, "total_billed": round(v, 2)}
        for k, v in sorted(by_vendor.items(), key=lambda x: x[1], reverse=True)[:10]
    ]
    return {
        "monthly_series": [by_month[k] for k in sorted(by_month.keys())],
        "top_vendors": top_vendors,
    }


@router.get("/analytics/invoices")
def get_invoice_analytics(current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    org_id = current_user["organization_id"]
    invoices = list(db.invoices.find({"organization_id": org_id}, {"_id": 0}))

    status_counts: Dict[str, int] = defaultdict(int)
    po_match_counts: Dict[str, int] = defaultdict(int)
    dup_counts: Dict[str, int] = defaultdict(int)

    for inv in invoices:
        status_counts[inv.get("status", "Draft")] += 1
        po_match_counts[inv.get("po_match_status", "UNKNOWN")] += 1
        dup_counts[inv.get("duplicate_status", "NONE")] += 1

    return {
        "total": len(invoices),
        "by_status": [{"status": k, "count": v} for k, v in status_counts.items()],
        "by_po_match": [{"match_status": k, "count": v} for k, v in po_match_counts.items()],
        "by_duplicate_status": [{"duplicate_status": k, "count": v} for k, v in dup_counts.items()],
    }


@router.get("/notifications")
def list_notifications(
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    items = list(
        db.notifications.find({"organization_id": current_user["organization_id"]}, {"_id": 0})
        .sort("created_at", -1)
        .limit(limit)
    )
    unread = sum(1 for n in items if not n.get("is_read"))
    return {"total": len(items), "unread": unread, "items": items}


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    db.notifications.update_one(
        {"id": notif_id, "organization_id": current_user["organization_id"]},
        {"$set": {"is_read": True}},
    )
    return {"ok": True}


@router.get("/audit-logs")
def list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_db()
    items = list(
        db.audit_logs.find({"organization_id": current_user["organization_id"]}, {"_id": 0})
        .sort("timestamp", -1)
        .limit(limit)
    )
    return {"total": len(items), "items": items}
