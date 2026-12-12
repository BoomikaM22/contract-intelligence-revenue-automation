"""Reliable backend invoice arithmetic, PDF generation, PO matching, and duplicate/anomaly detection."""
import io
import math
from datetime import date, datetime
from difflib import SequenceMatcher
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas
from sklearn.ensemble import IsolationForest


def compute_invoice_totals(
    items: List[Dict[str, Any]],
    tax_rate: float = 0.0,
    paid_amount: float = 0.0,
) -> Dict[str, Any]:
    """Deterministic backend calculation for line totals, subtotal, tax, total, and balance due."""
    normalized_items: List[Dict[str, Any]] = []
    subtotal = 0.0
    for it in items:
        qty = float(it["quantity"])
        unit_price = float(it["unit_price"])
        item_tax = float(it.get("tax_rate", 0.0))
        line_total = round(qty * unit_price, 2)
        subtotal += line_total
        normalized_items.append(
            {
                "description": str(it["description"]).strip(),
                "quantity": qty,
                "unit_price": round(unit_price, 2),
                "tax_rate": round(item_tax, 4),
                "line_total": line_total,
            }
        )

    subtotal = round(subtotal, 2)
    tax_amount = round(subtotal * float(tax_rate), 2)
    total_amount = round(subtotal + tax_amount, 2)
    paid = round(float(paid_amount), 2)
    balance_due = round(max(0.0, total_amount - paid), 2)

    return {
        "items": normalized_items,
        "subtotal": subtotal,
        "tax_amount": tax_amount,
        "total_amount": total_amount,
        "paid_amount": paid,
        "balance_due": balance_due,
    }


def match_invoice_to_po(
    invoice: Dict[str, Any],
    po: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Compare an invoice against its linked Purchase Order and explain every discrepancy."""
    if po is None:
        return {
            "match_status": "MISSING_PO",
            "matched": False,
            "discrepancies": [
                {
                    "type": "missing_po",
                    "severity": "high",
                    "message": "No matching Purchase Order linked or found for this invoice.",
                }
            ],
            "summary": "Missing Purchase Order — human approval required.",
        }

    discrepancies: List[Dict[str, Any]] = []

    if (invoice.get("vendor_name") or "").strip().lower() != (po.get("vendor_name") or "").strip().lower():
        discrepancies.append(
            {
                "type": "vendor_mismatch",
                "severity": "high",
                "message": f"Vendor mismatch: invoice has '{invoice.get('vendor_name')}' vs PO '{po.get('vendor_name')}'.",
            }
        )

    if (invoice.get("customer_name") or "").strip().lower() != (po.get("customer_name") or "").strip().lower():
        discrepancies.append(
            {
                "type": "customer_mismatch",
                "severity": "medium",
                "message": f"Customer mismatch: invoice has '{invoice.get('customer_name')}' vs PO '{po.get('customer_name')}'.",
            }
        )

    if (invoice.get("currency") or "USD").upper() != (po.get("currency") or "USD").upper():
        discrepancies.append(
            {
                "type": "currency_mismatch",
                "severity": "high",
                "message": f"Currency mismatch: invoice {invoice.get('currency')} vs PO {po.get('currency')}.",
            }
        )

    inv_tax = float(invoice.get("tax_rate", 0.0))
    po_tax = float(po.get("tax_rate", 0.0))
    if abs(inv_tax - po_tax) > 0.005:
        discrepancies.append(
            {
                "type": "tax_mismatch",
                "severity": "medium",
                "message": f"Tax rate mismatch: invoice {inv_tax*100:.2f}% vs PO {po_tax*100:.2f}%.",
            }
        )

    po_items_by_desc = {
        (it.get("description") or "").strip().lower(): it for it in po.get("items", [])
    }

    for inv_it in invoice.get("items", []):
        desc_key = (inv_it.get("description") or "").strip().lower()
        po_it = po_items_by_desc.get(desc_key)
        if not po_it:
            # Fuzzy description fallback
            for k, cand in po_items_by_desc.items():
                if SequenceMatcher(None, desc_key, k).ratio() >= 0.8:
                    po_it = cand
                    break
        if not po_it:
            discrepancies.append(
                {
                    "type": "unmatched_line_item",
                    "severity": "medium",
                    "message": f"Line item '{inv_it.get('description')}' not found in PO {po.get('po_number')}.",
                }
            )
            continue

        if abs(float(inv_it["quantity"]) - float(po_it["quantity"])) > 0.01:
            discrepancies.append(
                {
                    "type": "quantity_mismatch",
                    "severity": "high",
                    "message": (
                        f"Quantity mismatch for '{inv_it['description']}': "
                        f"invoiced {inv_it['quantity']} vs PO {po_it['quantity']}."
                    ),
                }
            )

        if abs(float(inv_it["unit_price"]) - float(po_it["unit_price"])) > 0.05:
            discrepancies.append(
                {
                    "type": "price_mismatch",
                    "severity": "high",
                    "message": (
                        f"Unit price mismatch for '{inv_it['description']}': "
                        f"invoiced ${inv_it['unit_price']:.2f} vs PO ${po_it['unit_price']:.2f}."
                    ),
                }
            )

    inv_total = float(invoice.get("total_amount", 0.0))
    po_total = float(po.get("total_amount", 0.0))
    if abs(inv_total - po_total) > 0.50:
        discrepancies.append(
            {
                "type": "total_mismatch",
                "severity": "high",
                "message": f"Total amount mismatch: invoiced {inv_total:,.2f} vs PO {po_total:,.2f}.",
            }
        )

    if not discrepancies:
        return {
            "match_status": "EXACT_MATCH",
            "matched": True,
            "discrepancies": [],
            "summary": f"Exact 3-way match verified against {po.get('po_number')}.",
        }

    has_high = any(d["severity"] == "high" for d in discrepancies)
    status = "MISMATCH" if has_high else "PARTIAL_MATCH"
    return {
        "match_status": status,
        "matched": False,
        "discrepancies": discrepancies,
        "summary": f"Detected {len(discrepancies)} discrepancy item(s) against {po.get('po_number')}.",
    }


def _parse_date_safe(val: Optional[str]) -> Optional[date]:
    if not val:
        return None
    try:
        return date.fromisoformat(str(val)[:10])
    except ValueError:
        return None


def _item_signature(inv: Dict[str, Any]) -> str:
    parts = sorted(
        f"{(it.get('description') or '').lower()}:{it.get('quantity')}:{it.get('unit_price')}"
        for it in inv.get("items", [])
    )
    return "|".join(parts)


def detect_duplicate_and_anomaly(
    candidate: Dict[str, Any],
    existing_invoices: List[Dict[str, Any]],
    run_anomaly_model: bool = True,
) -> Dict[str, Any]:
    """Detect confirmed duplicates, potential duplicates, and IsolationForest statistical anomalies."""
    cand_id = candidate.get("id")
    cand_num = (candidate.get("invoice_number") or "").strip().lower()
    cand_vendor = (candidate.get("vendor_name") or "").strip().lower()
    cand_total = float(candidate.get("total_amount", 0.0))
    cand_date = _parse_date_safe(candidate.get("issue_date"))
    cand_sig = _item_signature(candidate)

    confirmed_matches: List[str] = []
    potential_matches: List[Dict[str, Any]] = []

    for other in existing_invoices:
        if cand_id and other.get("id") == cand_id:
            continue
        other_num = (other.get("invoice_number") or "").strip().lower()
        other_vendor = (other.get("vendor_name") or "").strip().lower()
        other_total = float(other.get("total_amount", 0.0))
        other_date = _parse_date_safe(other.get("issue_date"))
        other_sig = _item_signature(other)

        # Rule 1: Exact invoice number & same vendor -> Confirmed Duplicate
        if cand_num and cand_num == other_num and cand_vendor == other_vendor:
            confirmed_matches.append(other["id"])
            continue

        # Rule 2: Same vendor + nearly identical amount + close date or high line-item similarity -> Potential Duplicate
        if cand_vendor == other_vendor and abs(cand_total - other_total) <= max(1.0, 0.005 * max(cand_total, 1.0)):
            days_apart = abs((cand_date - other_date).days) if (cand_date and other_date) else 0
            sim = SequenceMatcher(None, cand_sig, other_sig).ratio() if (cand_sig and other_sig) else 0.0
            if days_apart <= 7 and sim >= 0.70:
                potential_matches.append(
                    {
                        "matched_invoice_id": other["id"],
                        "matched_invoice_number": other.get("invoice_number"),
                        "days_apart": days_apart,
                        "similarity": round(sim, 3),
                    }
                )

    if confirmed_matches:
        duplicate_status = "CONFIRMED_DUPLICATE"
        reason = f"Exact invoice number & vendor match with existing invoice(s): {', '.join(confirmed_matches[:3])}."
    elif potential_matches:
        duplicate_status = "POTENTIAL_DUPLICATE"
        reason = f"Same vendor & amount within {potential_matches[0]['days_apart']}d of {potential_matches[0]['matched_invoice_number']}."
    else:
        duplicate_status = "NONE"
        reason = "No duplicate match detected."

    # Statistical Anomaly Detection using Isolation Forest when sufficient history exists
    anomaly_flagged = False
    anomaly_score = 0.0
    if run_anomaly_model and len(existing_invoices) >= 15:
        features = []
        for inv in existing_invoices:
            iss = _parse_date_safe(inv.get("issue_date"))
            due = _parse_date_safe(inv.get("due_date"))
            term_days = (due - iss).days if (iss and due) else 30
            features.append(
                [
                    float(inv.get("total_amount", 0.0)),
                    float(inv.get("tax_rate", 0.08)),
                    float(len(inv.get("items", []))),
                    float(max(0, term_days)),
                ]
            )
        X = np.array(features, dtype=np.float64)
        clf = IsolationForest(contamination=0.06, random_state=42)
        clf.fit(X)

        c_iss = _parse_date_safe(candidate.get("issue_date"))
        c_due = _parse_date_safe(candidate.get("due_date"))
        c_days = (c_due - c_iss).days if (c_iss and c_due) else 30
        c_vec = np.array(
            [[cand_total, float(candidate.get("tax_rate", 0.08)), float(len(candidate.get("items", []))), float(max(0, c_days))]],
            dtype=np.float64,
        )
        pred = int(clf.predict(c_vec)[0])  # -1 = anomaly, 1 = normal
        raw_score = float(clf.decision_function(c_vec)[0])
        anomaly_score = round(raw_score, 4)
        anomaly_flagged = pred == -1

    return {
        "duplicate_status": duplicate_status,
        "confirmed_matches": confirmed_matches,
        "potential_matches": potential_matches,
        "anomaly_flagged": anomaly_flagged,
        "anomaly_score": anomaly_score,
        "requires_human_review": duplicate_status != "NONE" or anomaly_flagged,
        "explanation": reason,
    }


def evaluate_detection_metrics(y_true: List[int], y_pred: List[int]) -> Dict[str, float]:
    """Compute precision, recall, and F1-score for duplicate/anomaly detection evaluation."""
    tp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 1)
    fp = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 0 and yp == 1)
    fn = sum(1 for yt, yp in zip(y_true, y_pred) if yt == 1 and yp == 0)

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) > 0 else 0.0
    return {
        "true_positives": tp,
        "false_positives": fp,
        "false_negatives": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4),
    }


def generate_invoice_pdf(invoice: Dict[str, Any]) -> bytes:
    """Render a clean enterprise invoice PDF using ReportLab."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=LETTER)
    width, height = LETTER

    # Header bar
    c.setFillColor(colors.HexColor("#1e1b4b"))
    c.rect(0, height - 1.1 * inch, width, 1.1 * inch, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(0.75 * inch, height - 0.65 * inch, f"INVOICE  {invoice.get('invoice_number', '')}")
    c.setFont("Helvetica", 10)
    c.drawRightString(width - 0.75 * inch, height - 0.60 * inch, f"Status: {invoice.get('status', 'Draft')}")

    # Metadata
    c.setFillColor(colors.black)
    y = height - 1.55 * inch
    c.setFont("Helvetica-Bold", 11)
    c.drawString(0.75 * inch, y, f"Vendor: {invoice.get('vendor_name', 'N/A')}")
    c.drawString(4.2 * inch, y, f"Issue Date: {invoice.get('issue_date', 'N/A')}")
    y -= 20
    c.setFont("Helvetica", 10)
    c.drawString(0.75 * inch, y, f"Bill To: {invoice.get('customer_name', 'N/A')}")
    c.drawString(4.2 * inch, y, f"Due Date: {invoice.get('due_date', 'N/A')}")
    y -= 18
    c.drawString(0.75 * inch, y, f"PO Number: {invoice.get('po_number') or 'N/A'}")
    c.drawString(4.2 * inch, y, f"Terms: {invoice.get('payment_terms', 'Net 30')}")

    # Line items table header
    y -= 36
    c.setFillColor(colors.HexColor("#eef2ff"))
    c.rect(0.75 * inch, y - 6, width - 1.5 * inch, 22, fill=1, stroke=0)
    c.setFillColor(colors.HexColor("#1e1b4b"))
    c.setFont("Helvetica-Bold", 10)
    c.drawString(0.85 * inch, y, "Description")
    c.drawRightString(4.8 * inch, y, "Qty")
    c.drawRightString(6.0 * inch, y, "Unit Price")
    c.drawRightString(width - 0.85 * inch, y, "Line Total")

    y -= 22
    c.setFillColor(colors.black)
    c.setFont("Helvetica", 10)
    curr = invoice.get("currency", "USD")
    for item in invoice.get("items", []):
        c.drawString(0.85 * inch, y, str(item.get("description", ""))[:48])
        c.drawRightString(4.8 * inch, y, f"{item.get('quantity', 0)}")
        c.drawRightString(6.0 * inch, y, f"{curr} {item.get('unit_price', 0):,.2f}")
        c.drawRightString(width - 0.85 * inch, y, f"{curr} {item.get('line_total', 0):,.2f}")
        y -= 18
        if y < 1.8 * inch:
            c.showPage()
            y = height - 1.0 * inch

    # Totals
    y -= 16
    c.line(4.5 * inch, y + 10, width - 0.75 * inch, y + 10)
    c.setFont("Helvetica", 10)
    c.drawRightString(6.1 * inch, y, "Subtotal:")
    c.drawRightString(width - 0.85 * inch, y, f"{curr} {invoice.get('subtotal', 0):,.2f}")
    y -= 18
    c.drawRightString(6.1 * inch, y, f"Tax ({float(invoice.get('tax_rate', 0))*100:.1f}%):")
    c.drawRightString(width - 0.85 * inch, y, f"{curr} {invoice.get('tax_amount', 0):,.2f}")
    y -= 20
    c.setFont("Helvetica-Bold", 12)
    c.drawRightString(6.1 * inch, y, "Total Amount:")
    c.drawRightString(width - 0.85 * inch, y, f"{curr} {invoice.get('total_amount', 0):,.2f}")
    y -= 18
    c.setFont("Helvetica", 10)
    c.drawRightString(6.1 * inch, y, "Balance Due:")
    c.drawRightString(width - 0.85 * inch, y, f"{curr} {invoice.get('balance_due', 0):,.2f}")

    c.setFont("Helvetica-Oblique", 8)
    c.setFillColor(colors.gray)
    c.drawString(0.75 * inch, 0.55 * inch, "Generated by ContractIQ — Requires human approval before financial settlement.")
    c.save()
    return buf.getvalue()
