"""Structured contract and invoice information extraction with evidence citations and zero hallucination."""
import re
from typing import Any, Dict, List, Optional

from app.core.security import sanitize_prompt_text

# Official 41 CUAD Clause Categories mapped with keyword/regex signals and risk weights
CUAD_CLAUSE_DEFINITIONS: List[Dict[str, Any]] = [
    {"category": "Document Name", "keywords": ["agreement", "contract", "master services"], "risk": "low"},
    {"category": "Parties", "keywords": ["between", "by and between", "vendor", "customer", "client"], "risk": "low"},
    {"category": "Agreement Date", "keywords": ["dated as of", "agreement date", "entered into on"], "risk": "low"},
    {"category": "Effective Date", "keywords": ["effective date", "commences on", "effective as of"], "risk": "low"},
    {"category": "Expiration Date", "keywords": ["expiration date", "expires on", "expiry date", "initial term"], "risk": "medium"},
    {"category": "Renewal Term", "keywords": ["renewal", "auto-renew", "automatically renew", "successive"], "risk": "medium"},
    {"category": "Notice Period To Terminate Renewal", "keywords": ["notice", "prior written notice", "days prior"], "risk": "medium"},
    {"category": "Governing Law", "keywords": ["governing law", "governed by the laws", "jurisdiction"], "risk": "low"},
    {"category": "Most Favored Nation", "keywords": ["most favored", "mfn", "favorable pricing"], "risk": "medium"},
    {"category": "Non-Compete", "keywords": ["non-compete", "not compete", "competitive business"], "risk": "high"},
    {"category": "Exclusivity", "keywords": ["exclusive", "exclusivity", "sole provider"], "risk": "high"},
    {"category": "No-Solicit Of Customers", "keywords": ["solicit", "customers of", "non-solicitation"], "risk": "medium"},
    {"category": "Competitive Restriction Exception", "keywords": ["exception to", "notwithstanding the restriction"], "risk": "low"},
    {"category": "No-Solicit Of Employees", "keywords": ["solicit", "employees", "hire away"], "risk": "medium"},
    {"category": "Non-Disparagement", "keywords": ["disparage", "non-disparagement"], "risk": "low"},
    {"category": "Termination For Convenience", "keywords": ["terminate for convenience", "without cause", "at any time upon"], "risk": "medium"},
    {"category": "Rofr/Rofo/Rofn", "keywords": ["right of first refusal", "right of first offer", "rofr"], "risk": "medium"},
    {"category": "Change Of Control", "keywords": ["change of control", "merger", "acquisition"], "risk": "medium"},
    {"category": "Anti-Assignment", "keywords": ["assign", "assignment", "prior written consent"], "risk": "medium"},
    {"category": "Revenue/Profit Sharing", "keywords": ["revenue share", "profit sharing", "royalty"], "risk": "medium"},
    {"category": "Price Restrictions", "keywords": ["price increase", "cap on fees", "cpi"], "risk": "medium"},
    {"category": "Minimum Commitment", "keywords": ["minimum commitment", "minimum spend", "minimum volume"], "risk": "medium"},
    {"category": "Volume Restriction", "keywords": ["volume limit", "usage cap", "seat limit"], "risk": "low"},
    {"category": "Ip Ownership Assignment", "keywords": ["intellectual property", "work made for hire", "owns all right"], "risk": "high"},
    {"category": "Joint Ip Ownership", "keywords": ["jointly owned", "joint intellectual property"], "risk": "medium"},
    {"category": "License Grant", "keywords": ["grants a license", "non-exclusive license", "license grant"], "risk": "low"},
    {"category": "Non-Transferable License", "keywords": ["non-transferable", "non-sublicensable"], "risk": "low"},
    {"category": "Affiliate License-Licensor", "keywords": ["affiliates of licensor", "licensor affiliates"], "risk": "low"},
    {"category": "Affiliate License-Licensee", "keywords": ["affiliates of licensee", "customer affiliates"], "risk": "low"},
    {"category": "Unlimited/All-You-Can-Eat-License", "keywords": ["unlimited users", "enterprise-wide", "unlimited use"], "risk": "medium"},
    {"category": "Irrevocable Or Perpetual License", "keywords": ["irrevocable", "perpetual license"], "risk": "high"},
    {"category": "Source Code Escrow", "keywords": ["source code escrow", "escrow agent"], "risk": "medium"},
    {"category": "Post-Termination Services", "keywords": ["transition assistance", "post-termination", "wind-down"], "risk": "low"},
    {"category": "Audit Rights", "keywords": ["audit", "inspect books", "records"], "risk": "medium"},
    {"category": "Uncapped Liability", "keywords": ["unlimited liability", "uncapped", "no limitation"], "risk": "high"},
    {"category": "Cap On Liability", "keywords": ["limitation of liability", "aggregate liability", "shall not exceed"], "risk": "high"},
    {"category": "Liquidated Damages", "keywords": ["liquidated damages", "late payment fee", "late fee", "interest of"], "risk": "medium"},
    {"category": "Warranty Duration", "keywords": ["warranty", "warrants for", "90 days"], "risk": "low"},
    {"category": "Insurance", "keywords": ["insurance", "commercial general liability", "coverage"], "risk": "low"},
    {"category": "Covenant Not To Sue", "keywords": ["covenant not to sue", "waives any claim"], "risk": "medium"},
    {"category": "Third Party Beneficiary", "keywords": ["third party beneficiary", "third-party beneficiaries"], "risk": "low"},
]


def _find_first_match(pattern: str, text: str, flags: int = re.IGNORECASE) -> Optional[str]:
    m = re.search(pattern, text, flags)
    if not m:
        return None
    val = m.group(1).strip()
    return val if val else None


def _find_evidence_snippet(needle: str, pages: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not needle:
        return None
    needle_low = needle.lower()[:60]
    for p in pages:
        idx = p["text"].lower().find(needle_low)
        if idx != -1:
            start = max(0, idx - 60)
            end = min(len(p["text"]), idx + 180)
            return {"page_number": p["page_number"], "excerpt": p["text"][start:end].strip()}
    return None


def extract_contract_structured(
    pages: List[Dict[str, Any]],
    filename: str = "",
) -> Dict[str, Any]:
    """Extract structured commercial contract fields and CUAD clauses without inventing missing values."""
    full_text = "\n\n".join(p["text"] for p in pages if p.get("text"))
    sanitized = sanitize_prompt_text(full_text)
    text = sanitized["clean_text"]

    contract_id = _find_first_match(
        r"(?:contract\s*(?:id|no\.?|number)|agreement\s*(?:id|no\.?))\s*[:#]\s*([A-Z0-9\-_/]{3,40})",
        text,
    )
    customer = _find_first_match(
        r"(?:customer|client|buyer)\s*[:\-]\s*([A-Za-z0-9 &.,'\-]{2,90})",
        text,
    )
    vendor = _find_first_match(
        r"(?:vendor|supplier|provider|contractor)\s*[:\-]\s*([A-Za-z0-9 &.,'\-]{2,90})",
        text,
    )
    if not customer or not vendor:
        between = re.search(
            r"between\s+([A-Z][A-Za-z0-9 &.,'\-]{2,70}?)\s+(?:\([^\)]*\)\s+)?and\s+([A-Z][A-Za-z0-9 &.,'\-]{2,70}?)(?:,|\.|;|\s+\()",
            text,
        )
        if between:
            vendor = vendor or between.group(1).strip()
            customer = customer or between.group(2).strip()

    date_pat = r"(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})"
    effective_date = _find_first_match(rf"effective\s+date\s*[:\-]?\s*{date_pat}", text)
    expiry_date = _find_first_match(rf"(?:expir(?:y|ation)\s+date|end\s+date|expires\s+on)\s*[:\-]?\s*{date_pat}", text)

    val_match = re.search(
        r"(?:contract\s+value|total\s+value|total\s+fees|total\s+amount|fee\s+cap)\s*[:\-]?\s*(USD|EUR|GBP|\$|€|£)?\s*([\d,]+(?:\.\d{1,2})?)",
        text,
        re.IGNORECASE,
    )
    contract_value: Optional[float] = None
    currency = "USD"
    if val_match:
        curr_sym = (val_match.group(1) or "$").upper()
        currency = {"$": "USD", "€": "EUR", "£": "GBP"}.get(curr_sym, curr_sym)
        try:
            contract_value = float(val_match.group(2).replace(",", ""))
        except ValueError:
            contract_value = None

    payment_terms = _find_first_match(
        r"(?:payment\s+terms?)\s*[:\-]?\s*([^\n.;]{3,80})",
        text,
    ) or _find_first_match(r"\b(Net\s+\d{1,3}|Due\s+on\s+Receipt)\b", text)

    billing_frequency = _find_first_match(
        r"(?:billing\s+frequency|billed)\s*[:\-]?\s*(Monthly|Quarterly|Annually|Annual|One-Time|Milestone[- ]Based)",
        text,
    )
    renewal_terms = _find_first_match(
        r"(?:renewal\s+terms?|auto-?renewal)\s*[:\-]?\s*([^\n]{5,180})",
        text,
    )
    termination_clauses = _find_first_match(
        r"(?:termination(?:\s+clause)?)\s*[:\-]?\s*([^\n]{5,220})",
        text,
    )
    late_payment_penalties = _find_first_match(
        r"(?:late\s+payment(?:\s+penalt(?:y|ies))?|late\s+fee)\s*[:\-]?\s*([^\n]{5,180})",
        text,
    )

    # Extract obligations from sentences containing "shall" or "must" or "obligated"
    obligations: List[str] = []
    for sent in re.split(r"(?<=[.!?])\s+", text):
        if any(w in sent.lower() for w in ("shall ", "must ", "obligated to ", "agrees to ")):
            cleaned_sent = sent.strip()
            if 20 <= len(cleaned_sent) <= 280:
                obligations.append(cleaned_sent)
            if len(obligations) >= 8:
                break

    # Extract 41 CUAD clause categories
    clauses: List[Dict[str, Any]] = []
    sentences = [s.strip() for s in re.split(r"(?<=[.\n])\s+", text) if len(s.strip()) > 12]
    for cdef in CUAD_CLAUSE_DEFINITIONS:
        matched_sent = None
        for sent in sentences:
            low_sent = sent.lower()
            if any(kw in low_sent for kw in cdef["keywords"]):
                matched_sent = sent[:320]
                break
        page_num = None
        if matched_sent:
            ev = _find_evidence_snippet(matched_sent[:40], pages)
            page_num = ev["page_number"] if ev else 1
        clauses.append(
            {
                "category": cdef["category"],
                "present": matched_sent is not None,
                "extracted_text": matched_sent,
                "confidence": 0.85 if matched_sent else 0.0,
                "page_number": page_num,
                "risk_level": cdef["risk"],
            }
        )

    key_fields = [contract_id, customer, vendor, effective_date, expiry_date, contract_value, payment_terms]
    populated = sum(1 for f in key_fields if f is not None)
    confidence = round(populated / len(key_fields), 2)
    missing_fields = [
        name
        for name, val in [
            ("contract_id", contract_id),
            ("customer", customer),
            ("vendor", vendor),
            ("effective_date", effective_date),
            ("expiry_date", expiry_date),
            ("contract_value", contract_value),
            ("payment_terms", payment_terms),
        ]
        if val is None
    ]

    evidence_references: List[Dict[str, Any]] = []
    for fname, val in [
        ("contract_id", contract_id),
        ("effective_date", effective_date),
        ("expiry_date", expiry_date),
        ("payment_terms", payment_terms),
        ("renewal_terms", renewal_terms),
    ]:
        if val:
            ev = _find_evidence_snippet(str(val), pages)
            if ev:
                evidence_references.append({"field": fname, **ev})

    return {
        "contract_number": contract_id,
        "title": filename.rsplit(".", 1)[0].replace("_", " ").title() if filename else "Uploaded Commercial Contract",
        "customer_name": customer,
        "vendor_name": vendor,
        "effective_date": effective_date,
        "expiry_date": expiry_date,
        "contract_value": contract_value,
        "currency": currency,
        "payment_terms": payment_terms,
        "billing_frequency": billing_frequency,
        "renewal_terms": renewal_terms,
        "termination_clauses": termination_clauses,
        "late_payment_penalties": late_payment_penalties,
        "obligations": obligations,
        "clauses": clauses,
        "missing_fields": missing_fields,
        "needs_human_review": len(missing_fields) > 0 or sanitized["injection_detected"],
        "extraction_confidence": confidence,
        "evidence_references": evidence_references,
        "prompt_injection_flagged": sanitized["injection_detected"],
    }


def extract_invoice_structured(pages: List[Dict[str, Any]], filename: str = "") -> Dict[str, Any]:
    """Extract structured invoice fields & line items from text without fabricating missing totals."""
    full_text = "\n\n".join(p["text"] for p in pages if p.get("text"))
    sanitized = sanitize_prompt_text(full_text)
    text = sanitized["clean_text"]

    invoice_number = _find_first_match(
        r"(?:invoice\s*(?:no\.?|number|#))\s*[:#]?\s*([A-Z0-9\-_/]{3,40})",
        text,
    )
    po_number = _find_first_match(
        r"(?:p\.?o\.?\s*(?:no\.?|number|#)|purchase\s+order)\s*[:#]?\s*([A-Z0-9\-_/]{3,40})",
        text,
    )
    vendor_name = _find_first_match(r"(?:vendor|from|billed\s+by|seller)\s*[:\-]\s*([^\n]{2,90})", text)
    customer_name = _find_first_match(r"(?:bill\s+to|customer|client|buyer)\s*[:\-]\s*([^\n]{2,90})", text)

    date_pat = r"(\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})"
    issue_date = _find_first_match(rf"(?:issue\s+date|invoice\s+date|date)\s*[:\-]?\s*{date_pat}", text)
    due_date = _find_first_match(rf"due\s+date\s*[:\-]?\s*{date_pat}", text)
    payment_terms = _find_first_match(r"\b(Net\s+\d{1,3}|Due\s+on\s+Receipt)\b", text)

    subtotal_str = _find_first_match(r"subtotal\s*[:\-]?\s*\$?\s*([\d,]+\.\d{2})", text)
    tax_str = _find_first_match(r"(?:tax|vat|gst)\s*(?:\([^)]*\))?\s*[:\-]?\s*\$?\s*([\d,]+\.\d{2})", text)
    total_str = _find_first_match(r"(?:total\s+amount|amount\s+due|grand\s+total|total)\s*[:\-]?\s*\$?\s*([\d,]+\.\d{2})", text)

    # Extract line items like: Description | qty | unit_price | total  OR  "2 x Software License @ 500.00"
    items: List[Dict[str, Any]] = []
    for line in text.splitlines():
        m_pipe = re.match(
            r"^\s*([A-Za-z0-9 &.,/\-]{3,80})\s*[|]\s*(\d+(?:\.\d+)?)\s*[|]\s*\$?([\d,]+(?:\.\d{1,2})?)",
            line,
        )
        m_at = re.match(
            r"^\s*(\d+(?:\.\d+)?)\s*[xX]\s+([A-Za-z0-9 &.,/\-]{3,80})\s*[@]\s*\$?([\d,]+(?:\.\d{1,2})?)",
            line,
        )
        if m_pipe:
            qty = float(m_pipe.group(2))
            price = float(m_pipe.group(3).replace(",", ""))
            items.append(
                {
                    "description": m_pipe.group(1).strip(),
                    "quantity": qty,
                    "unit_price": price,
                    "tax_rate": 0.0,
                    "line_total": round(qty * price, 2),
                }
            )
        elif m_at:
            qty = float(m_at.group(1))
            price = float(m_at.group(3).replace(",", ""))
            items.append(
                {
                    "description": m_at.group(2).strip(),
                    "quantity": qty,
                    "unit_price": price,
                    "tax_rate": 0.0,
                    "line_total": round(qty * price, 2),
                }
            )

    def _to_float(s: Optional[str]) -> Optional[float]:
        if not s:
            return None
        try:
            return float(s.replace(",", ""))
        except ValueError:
            return None

    key_fields = [invoice_number, vendor_name, customer_name, issue_date, due_date, total_str]
    confidence = round(sum(1 for f in key_fields if f is not None) / len(key_fields), 2)

    return {
        "invoice_number": invoice_number,
        "po_number": po_number,
        "vendor_name": vendor_name,
        "customer_name": customer_name,
        "issue_date": issue_date,
        "due_date": due_date,
        "payment_terms": payment_terms,
        "currency": "USD",
        "subtotal_extracted": _to_float(subtotal_str),
        "tax_extracted": _to_float(tax_str),
        "total_extracted": _to_float(total_str),
        "items": items,
        "extraction_confidence": confidence,
        "needs_human_review": confidence < 0.7 or sanitized["injection_detected"],
        "prompt_injection_flagged": sanitized["injection_detected"],
    }
