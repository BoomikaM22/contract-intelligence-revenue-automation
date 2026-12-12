"""Generate reproducible synthetic B2B contracts, POs, invoices, payments, and discrepancy scenarios."""
import json
import random
from datetime import date, timedelta
from pathlib import Path
from typing import Any, Dict, List

import pandas as pd
from faker import Faker

ROOT = Path(__file__).resolve().parents[1]
SYNTHETIC_DIR = ROOT / "datasets" / "synthetic"
SYNTHETIC_DIR.mkdir(parents=True, exist_ok=True)

SEED = 42
random.seed(SEED)
fake = Faker()
Faker.seed(SEED)

CURRENCIES = ["USD", "USD", "USD", "EUR", "GBP"]
PAYMENT_TERMS = ["Net 15", "Net 30", "Net 45", "Net 60"]
BILLING_FREQS = ["Monthly", "Quarterly", "Annually", "Milestone-Based"]
SERVICE_CATALOG = [
    ("Enterprise Cloud Platform License", 1200.0),
    ("AI Document Extraction API Tier", 850.0),
    ("Managed Security & Compliance Audit", 2400.0),
    ("Dedicated Engineering Support Hours", 195.0),
    ("Data Warehouse Connector Add-On", 600.0),
    ("Annual SLA Priority Support", 3500.0),
]


def _days_for_terms(term: str) -> int:
    return int(term.split()[-1]) if term.startswith("Net ") else 30


def generate_all() -> Dict[str, Any]:
    ref_today = date(2026, 12, 12)

    # 1. Generate 50 Vendors
    vendors: List[Dict[str, Any]] = []
    for i in range(1, 51):
        vendors.append(
            {
                "id": f"vnd_{i:03d}",
                "name": f"{fake.company()} {random.choice(['Systems', 'Solutions', 'Tech', 'Services', 'Labs'])}",
                "email": fake.company_email(),
                "tax_id": f"US-EIN-{random.randint(10,99)}-{random.randint(1000000,9999999)}",
                "country": random.choice(["United States", "United Kingdom", "Germany", "Canada"]),
                "default_currency": random.choice(CURRENCIES),
                "is_synthetic": True,
            }
        )

    # 2. Generate 30 Customers
    customers: List[Dict[str, Any]] = []
    for i in range(1, 31):
        customers.append(
            {
                "id": f"cst_{i:03d}",
                "name": fake.company(),
                "email": fake.company_email(),
                "industry": random.choice(["FinTech", "Healthcare", "SaaS", "Logistics", "Retail", "Manufacturing"]),
                "country": random.choice(["United States", "United Kingdom", "Germany", "Canada"]),
                "is_synthetic": True,
            }
        )

    # 3. Generate 100 Commercial Contracts
    contracts: List[Dict[str, Any]] = []
    for i in range(1, 101):
        vendor = random.choice(vendors)
        customer = random.choice(customers)
        eff_date = ref_today - timedelta(days=random.randint(30, 540))
        # Make ~15% expired, ~15% expiring soon (within 45 days), ~70% active
        if i <= 15:
            exp_date = ref_today - timedelta(days=random.randint(5, 90))
            status = "Expired"
        elif i <= 30:
            exp_date = ref_today + timedelta(days=random.randint(5, 45))
            status = "Expiring Soon"
        else:
            exp_date = ref_today + timedelta(days=random.randint(60, 420))
            status = "Active"

        term = random.choice(PAYMENT_TERMS)
        val = round(random.uniform(25000, 450000), 2)
        contracts.append(
            {
                "id": f"cnt_{i:04d}",
                "contract_number": f"MSA-2026-{i:04d}",
                "title": f"Master Services Agreement — {vendor['name']} & {customer['name']}",
                "vendor_id": vendor["id"],
                "vendor_name": vendor["name"],
                "customer_id": customer["id"],
                "customer_name": customer["name"],
                "effective_date": eff_date.isoformat(),
                "expiry_date": exp_date.isoformat(),
                "contract_value": val,
                "currency": vendor["default_currency"],
                "payment_terms": term,
                "billing_frequency": random.choice(BILLING_FREQS),
                "renewal_terms": "Auto-renews for successive 12-month terms unless 30 days prior written notice is given.",
                "termination_clauses": "Either party may terminate for material breach after 30 days written cure notice.",
                "late_payment_penalties": "1.5% monthly interest on overdue undisputed balances after 15-day grace period.",
                "obligations": [
                    "Vendor shall maintain 99.9% platform uptime SLA.",
                    f"Customer shall remit payment within {term} of valid invoice receipt.",
                ],
                "status": status,
                "extraction_confidence": round(random.uniform(0.86, 0.99), 2),
                "needs_human_review": i % 11 == 0,
                "is_synthetic": True,
            }
        )

    # 4. Generate 150 Purchase Orders linked to contracts
    purchase_orders: List[Dict[str, Any]] = []
    for i in range(1, 151):
        contract = contracts[(i - 1) % len(contracts)]
        issue_dt = date.fromisoformat(contract["effective_date"]) + timedelta(days=random.randint(1, 45))
        chosen = random.sample(SERVICE_CATALOG, k=random.randint(1, 3))
        items = []
        subtotal = 0.0
        for desc, base_price in chosen:
            qty = random.randint(1, 15)
            unit_price = round(base_price * random.uniform(0.9, 1.15), 2)
            line_total = round(qty * unit_price, 2)
            subtotal += line_total
            items.append(
                {
                    "description": desc,
                    "quantity": qty,
                    "unit_price": unit_price,
                    "tax_rate": 0.08,
                    "line_total": line_total,
                }
            )
        tax_amt = round(subtotal * 0.08, 2)
        purchase_orders.append(
            {
                "id": f"po_{i:04d}",
                "po_number": f"PO-2026-{i:04d}",
                "vendor_id": contract["vendor_id"],
                "vendor_name": contract["vendor_name"],
                "customer_id": contract["customer_id"],
                "customer_name": contract["customer_name"],
                "contract_id": contract["id"],
                "issue_date": issue_dt.isoformat(),
                "expected_delivery_date": (issue_dt + timedelta(days=14)).isoformat(),
                "currency": contract["currency"],
                "tax_rate": 0.08,
                "subtotal": round(subtotal, 2),
                "tax_amount": tax_amt,
                "total_amount": round(subtotal + tax_amt, 2),
                "items": items,
                "status": "Open",
                "is_synthetic": True,
            }
        )

    # 5. Generate 500 Invoices + 300 Payments + 100 explicit discrepancy scenarios
    # Scenarios breakdown across 500 invoices:
    # 1..220: Clean Paid invoices (220)
    # 221..300: Clean Partially Paid invoices (80) -> together 300 payment records!
    # 301..360: Clean Unpaid / Sent / Approved invoices (60)
    # 361..400: Overdue invoices (40)
    # 401..500: 100 Discrepancy Scenarios (20 duplicate invoices, 20 incorrect amounts/qty,
    #           20 missing POs, 20 expired contract / incorrect payment terms, 20 tax discrepancies)
    invoices: List[Dict[str, Any]] = []
    payments: List[Dict[str, Any]] = []
    discrepancy_scenarios: List[Dict[str, Any]] = []

    payment_counter = 1

    for i in range(1, 501):
        po = purchase_orders[(i - 1) % len(purchase_orders)]
        contract = next(c for c in contracts if c["id"] == po["contract_id"])
        inv_items = [dict(it) for it in po["items"]]
        tax_rate = po["tax_rate"]
        inv_terms = contract["payment_terms"]

        if i <= 220:
            cycle_offset = 120 + ((i - 1) // len(purchase_orders)) * 40
            issue_dt = ref_today - timedelta(days=cycle_offset + random.randint(0, 20))
        else:
            cycle_offset = 80
            issue_dt = ref_today - timedelta(days=cycle_offset + random.randint(0, 20))
        due_dt = issue_dt + timedelta(days=_days_for_terms(inv_terms))

        scenario_type = "clean"
        po_id = po["id"]
        po_number = po["po_number"]
        dup_status = "NONE"
        po_match_status = "EXACT_MATCH"
        anomaly_flag = False
        status = "Sent"

        if 1 <= i <= 220:
            status = "Paid"
            scenario_type = "paid"
        elif 221 <= i <= 300:
            status = "Partially Paid"
            scenario_type = "partially_paid"
        elif 301 <= i <= 360:
            due_dt = ref_today + timedelta(days=random.randint(5, 40))
            issue_dt = due_dt - timedelta(days=_days_for_terms(inv_terms))
            status = random.choice(["Sent", "Approved", "Pending Approval"])
            scenario_type = "unpaid_current"
        elif 361 <= i <= 400:
            due_dt = ref_today - timedelta(days=random.randint(5, 75))
            issue_dt = due_dt - timedelta(days=_days_for_terms(inv_terms))
            status = "Overdue"
            scenario_type = "overdue"
        elif 401 <= i <= 420:
            # Duplicate invoice of an earlier invoice (exact or near-duplicate)
            orig = invoices[i - 401]
            inv_items = [dict(it) for it in orig["items"]]
            po_id = orig["po_id"]
            po_number = orig["po_number"]
            contract = next(c for c in contracts if c["id"] == orig["contract_id"])
            issue_dt = date.fromisoformat(orig["issue_date"]) + timedelta(days=random.choice([0, 1, 2]))
            due_dt = date.fromisoformat(orig["due_date"])
            dup_status = "CONFIRMED_DUPLICATE" if i % 2 == 0 else "POTENTIAL_DUPLICATE"
            status = "Disputed"
            scenario_type = "duplicate_invoice"
        elif 421 <= i <= 440:
            # Incorrect amount / price or quantity mismatch vs PO
            inv_items[0]["unit_price"] = round(inv_items[0]["unit_price"] * 1.35, 2)
            inv_items[0]["line_total"] = round(inv_items[0]["quantity"] * inv_items[0]["unit_price"], 2)
            po_match_status = "MISMATCH"
            status = "Disputed"
            anomaly_flag = True
            scenario_type = "incorrect_amount"
        elif 441 <= i <= 460:
            # Missing PO
            po_id = None
            po_number = None
            po_match_status = "MISSING_PO"
            status = "Pending Approval"
            scenario_type = "missing_po"
        elif 461 <= i <= 480:
            # Expired contract or incorrect payment terms
            if i % 2 == 0:
                expired_contract = next(c for c in contracts if c["status"] == "Expired")
                contract = expired_contract
                po_id = None
                po_number = None
                po_match_status = "MISSING_PO"
                scenario_type = "expired_contract"
            else:
                inv_terms = "Due on Receipt" if contract["payment_terms"] != "Due on Receipt" else "Net 10"
                scenario_type = "incorrect_payment_terms"
            status = "Disputed"
        else:  # 481..500: Tax discrepancies
            tax_rate = 0.18
            po_match_status = "MISMATCH"
            status = "Disputed"
            scenario_type = "tax_discrepancy"

        subtotal = round(sum(it["quantity"] * it["unit_price"] for it in inv_items), 2)
        tax_amount = round(subtotal * tax_rate, 2)
        total_amount = round(subtotal + tax_amount, 2)

        inv_number = (
            invoices[i - 401]["invoice_number"]
            if (401 <= i <= 420 and i % 2 == 0)
            else f"INV-2026-{i:04d}"
        )

        paid_amount = 0.0
        if status == "Paid":
            paid_amount = total_amount
        elif status == "Partially Paid":
            paid_amount = round(total_amount * random.uniform(0.3, 0.7), 2)

        balance_due = round(max(0.0, total_amount - paid_amount), 2)

        inv_id = f"inv_{i:04d}"
        inv_doc = {
            "id": inv_id,
            "invoice_number": inv_number,
            "vendor_id": contract["vendor_id"],
            "vendor_name": contract["vendor_name"],
            "customer_id": contract["customer_id"],
            "customer_name": contract["customer_name"],
            "contract_id": contract["id"],
            "po_id": po_id,
            "po_number": po_number,
            "issue_date": issue_dt.isoformat(),
            "due_date": due_dt.isoformat(),
            "currency": contract["currency"],
            "payment_terms": inv_terms,
            "tax_rate": tax_rate,
            "subtotal": subtotal,
            "tax_amount": tax_amount,
            "total_amount": total_amount,
            "paid_amount": paid_amount,
            "balance_due": balance_due,
            "items": inv_items,
            "status": status,
            "po_match_status": po_match_status,
            "duplicate_status": dup_status,
            "anomaly_flagged": anomaly_flag,
            "scenario_label": scenario_type,
            "is_synthetic": True,
        }
        invoices.append(inv_doc)

        if paid_amount > 0:
            pay_dt = issue_dt + timedelta(days=random.randint(3, 25))
            payments.append(
                {
                    "id": f"pay_{payment_counter:04d}",
                    "invoice_id": inv_id,
                    "invoice_number": inv_number,
                    "vendor_id": contract["vendor_id"],
                    "customer_id": contract["customer_id"],
                    "amount": paid_amount,
                    "currency": contract["currency"],
                    "payment_date": pay_dt.isoformat(),
                    "payment_method": random.choice(["ACH", "Wire", "Card"]),
                    "reference_number": f"TXN-{random.randint(10000000, 99999999)}",
                    "human_approved": True,
                    "is_synthetic": True,
                }
            )
            payment_counter += 1

        if i > 400:
            discrepancy_scenarios.append(
                {
                    "scenario_id": f"disc_{i-400:03d}",
                    "invoice_id": inv_id,
                    "invoice_number": inv_number,
                    "scenario_type": scenario_type,
                    "po_match_status": po_match_status,
                    "duplicate_status": dup_status,
                    "contract_status": contract["status"],
                    "expected_total": po["total_amount"] if po_id else None,
                    "invoiced_total": total_amount,
                    "is_synthetic": True,
                }
            )

    datasets = {
        "vendors": vendors,
        "customers": customers,
        "contracts": contracts,
        "purchase_orders": purchase_orders,
        "invoices": invoices,
        "payments": payments,
        "discrepancy_scenarios": discrepancy_scenarios,
    }

    for name, rows in datasets.items():
        with open(SYNTHETIC_DIR / f"{name}.json", "w", encoding="utf-8") as f:
            json.dump(rows, f, indent=2)
        pd.DataFrame(rows).to_csv(SYNTHETIC_DIR / f"{name}.csv", index=False)

    manifest = {k: len(v) for k, v in datasets.items()}
    manifest["seed"] = SEED
    manifest["is_synthetic"] = True
    with open(SYNTHETIC_DIR / "manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    return manifest


if __name__ == "__main__":
    summary = generate_all()
    print("Synthetic datasets generated:", json.dumps(summary, indent=2))
