"""Seed synthetic dataset records into MongoDB and SQLAlchemy ledger for demo/evaluation."""
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict

from app.core.security import hash_password
from app.database.mongo import get_db
from app.database.sql_ledger import record_ledger_entry
from app.utils.audit import create_notification

ROOT = Path(__file__).resolve().parents[3]
BACKEND_ROOT = Path(__file__).resolve().parents[2]
SYNTHETIC_DIR = (
    ROOT / "datasets" / "synthetic"
    if (ROOT / "datasets" / "synthetic" / "contracts.json").exists()
    else BACKEND_ROOT / "datasets" / "synthetic"
)


def seed_organization_from_synthetic(
    organization_id: str,
    user_id: str,
    limit_contracts: int = 100,
    limit_pos: int = 150,
    limit_invoices: int = 500,
) -> Dict[str, int]:
    """Load generated synthetic datasets into MongoDB scoped to organization_id."""
    db = get_db()
    if not (SYNTHETIC_DIR / "contracts.json").exists():
        return {"contracts": 0, "purchase_orders": 0, "invoices": 0, "payments": 0}

    now = datetime.now(timezone.utc)

    def _load(name: str):
        return json.loads((SYNTHETIC_DIR / f"{name}.json").read_text(encoding="utf-8"))

    vendors = _load("vendors")
    customers = _load("customers")
    contracts = _load("contracts")[:limit_contracts]
    pos = _load("purchase_orders")[:limit_pos]
    invoices = _load("invoices")[:limit_invoices]
    payments = _load("payments")

    # Avoid duplicate seeding if org already has data
    if db.contracts.count_documents({"organization_id": organization_id}) > 0:
        return {"already_seeded": 1}

    for v in vendors:
        v_doc = {**v, "id": f"{organization_id}_{v['id']}", "organization_id": organization_id, "created_at": now}
        db.vendors.replace_one({"organization_id": organization_id, "id": v_doc["id"]}, v_doc, upsert=True)

    for c in customers:
        c_doc = {**c, "id": f"{organization_id}_{c['id']}", "organization_id": organization_id, "created_at": now}
        db.customers.replace_one({"organization_id": organization_id, "id": c_doc["id"]}, c_doc, upsert=True)

    for cnt in contracts:
        cnt_doc = {
            **cnt,
            "id": f"{organization_id}_{cnt['id']}",
            "vendor_id": f"{organization_id}_{cnt['vendor_id']}",
            "customer_id": f"{organization_id}_{cnt['customer_id']}",
            "organization_id": organization_id,
            "created_by": user_id,
            "created_at": now,
            "updated_at": now,
        }
        db.contracts.insert_one(cnt_doc)

    for po in pos:
        po_doc = {
            **po,
            "id": f"{organization_id}_{po['id']}",
            "vendor_id": f"{organization_id}_{po['vendor_id']}",
            "customer_id": f"{organization_id}_{po['customer_id']}",
            "contract_id": f"{organization_id}_{po['contract_id']}",
            "organization_id": organization_id,
            "created_by": user_id,
            "created_at": now,
        }
        db.purchase_orders.insert_one(po_doc)

    inv_id_set = set()
    for inv in invoices:
        scoped_id = f"{organization_id}_{inv['id']}"
        inv_id_set.add(inv["id"])
        inv_doc = {
            **inv,
            "id": scoped_id,
            "vendor_id": f"{organization_id}_{inv['vendor_id']}",
            "customer_id": f"{organization_id}_{inv['customer_id']}",
            "contract_id": f"{organization_id}_{inv['contract_id']}",
            "po_id": f"{organization_id}_{inv['po_id']}" if inv.get("po_id") else None,
            "organization_id": organization_id,
            "created_by": user_id,
            "created_at": now,
            "updated_at": now,
        }
        db.invoices.insert_one(inv_doc)

    pay_count = 0
    for pay in payments:
        if pay["invoice_id"] not in inv_id_set:
            continue
        pay_doc = {
            **pay,
            "id": f"{organization_id}_{pay['id']}",
            "invoice_id": f"{organization_id}_{pay['invoice_id']}",
            "vendor_id": f"{organization_id}_{pay['vendor_id']}",
            "customer_id": f"{organization_id}_{pay['customer_id']}",
            "organization_id": organization_id,
            "recorded_by": user_id,
            "created_at": now,
        }
        db.payments.insert_one(pay_doc)
        pay_count += 1

    # Record sample summary ledger check & initial notifications
    overdue_cnt = sum(1 for i in invoices if i["status"] == "Overdue")
    disputed_cnt = sum(1 for i in invoices if i["status"] == "Disputed")
    create_notification(
        organization_id=organization_id,
        title=f"Synthetic portfolio loaded: {len(invoices)} invoices",
        message=f"Dataset flagged {overdue_cnt} overdue and {disputed_cnt} discrepancy/duplicate invoices for review (synthetic data).",
        severity="info",
        category="system",
    )

    return {
        "vendors": len(vendors),
        "customers": len(customers),
        "contracts": len(contracts),
        "purchase_orders": len(pos),
        "invoices": len(invoices),
        "payments": pay_count,
    }


def ensure_demo_workspace_seeded() -> Dict[str, Any]:
    """Ensure a ready-to-explore demo account exists with synthetic business records."""
    db = get_db()
    demo_email = "demo@contractiq.ai"
    existing = db.users.find_one({"email": demo_email})
    if existing:
        return {"demo_email": demo_email, "already_exists": True}

    org_id = "org_demo_001"
    user_id = "usr_demo_001"
    now = datetime.now(timezone.utc)
    db.organizations.insert_one(
        {
            "id": org_id,
            "name": "ContractIQ Demo Enterprise",
            "default_currency": "USD",
            "auto_flag_threshold_usd": 25000.0,
            "require_dual_approval_above": 50000.0,
            "created_at": now,
        }
    )
    db.users.insert_one(
        {
            "id": user_id,
            "email": demo_email,
            "full_name": "Alex Rivera (Demo Admin)",
            "password_hash": hash_password("DemoPass123!"),
            "role": "admin",
            "organization_id": org_id,
            "organization_name": "ContractIQ Demo Enterprise",
            "is_active": True,
            "created_at": now,
        }
    )
    stats = seed_organization_from_synthetic(org_id, user_id)
    record_ledger_entry(
        organization_id=org_id,
        invoice_id="demo_seed",
        invoice_number="SEED-SUMMARY",
        entry_type="ADJUSTMENT",
        amount=0.0,
        currency="USD",
        balance_after=0.0,
        recorded_by=user_id,
        reference="SYNTHETIC_DEMO_INIT",
    )
    return {"demo_email": demo_email, "seeded": stats}
