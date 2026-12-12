"""Four specialized AI Agents and the central Workflow Orchestrator with strict human-approval gates."""
import logging
import uuid
from datetime import date, datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.security import sanitize_prompt_text
from app.database.mongo import get_db
from app.services.extraction_service import extract_contract_structured, extract_invoice_structured
from app.services.invoice_service import detect_duplicate_and_anomaly, match_invoice_to_po
from app.utils.audit import create_notification, log_audit_event

logger = logging.getLogger("contractiq.agents")


class BaseAgent:
    agent_name: str = "BaseAgent"
    allowed_tools: List[str] = []

    def _record_execution(
        self,
        organization_id: str,
        user_id: str,
        action: str,
        input_summary: Dict[str, Any],
        output_summary: Dict[str, Any],
        tool_calls: List[str],
        requires_human_approval: bool = False,
        status: str = "completed",
    ) -> Dict[str, Any]:
        db = get_db()
        doc = {
            "id": f"agt_{uuid.uuid4().hex[:12]}",
            "organization_id": organization_id,
            "user_id": user_id,
            "agent_name": self.agent_name,
            "action": action,
            "allowed_tools": self.allowed_tools,
            "tool_calls": tool_calls,
            "input_summary": input_summary,
            "output_summary": output_summary,
            "requires_human_approval": requires_human_approval,
            "status": status,
            "created_at": datetime.now(timezone.utc),
        }
        db.agent_executions.insert_one(doc.copy())
        doc.pop("_id", None)
        return doc


class ContractAnalysisAgent(BaseAgent):
    agent_name = "ContractAnalysisAgent"
    allowed_tools = ["sanitize_prompt", "extract_contract_clauses", "check_missing_fields", "summarize_obligations"]

    def run(
        self,
        organization_id: str,
        user_id: str,
        text: Optional[str] = None,
        document_id: Optional[str] = None,
        contract_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        db = get_db()
        pages: List[Dict[str, Any]] = []
        filename = "contract.txt"

        if document_id:
            doc = db.documents.find_one({"id": document_id, "organization_id": organization_id})
            if doc:
                filename = doc.get("filename", filename)
                pages = doc.get("pages", [{"page_number": 1, "text": doc.get("full_text", "")}])
        elif contract_id:
            cnt = db.contracts.find_one({"id": contract_id, "organization_id": organization_id})
            if cnt:
                summary_out = {
                    "contract_id": cnt["id"],
                    "contract_number": cnt.get("contract_number"),
                    "payment_terms": cnt.get("payment_terms"),
                    "expiry_date": cnt.get("expiry_date"),
                    "obligations": cnt.get("obligations", []),
                    "clauses_present": len([c for c in cnt.get("clauses", []) if c.get("present")]),
                    "needs_human_review": cnt.get("needs_human_review", False),
                }
                return self._record_execution(
                    organization_id,
                    user_id,
                    "analyze_existing_contract",
                    {"contract_id": contract_id},
                    summary_out,
                    ["load_contract_record", "summarize_obligations"],
                    requires_human_approval=bool(cnt.get("needs_human_review")),
                )

        if text and not pages:
            pages = [{"page_number": 1, "text": text}]

        sanitized = sanitize_prompt_text("\n".join(p["text"] for p in pages))
        extracted = extract_contract_structured(pages, filename=filename)
        present_clauses = [c for c in extracted["clauses"] if c["present"]]
        high_risk = [c["category"] for c in present_clauses if c["risk_level"] == "high"]

        output = {
            "extracted_fields": {
                k: extracted.get(k)
                for k in (
                    "contract_number",
                    "customer_name",
                    "vendor_name",
                    "effective_date",
                    "expiry_date",
                    "contract_value",
                    "currency",
                    "payment_terms",
                    "billing_frequency",
                    "renewal_terms",
                    "termination_clauses",
                    "late_payment_penalties",
                )
            },
            "obligations": extracted["obligations"],
            "missing_fields": extracted["missing_fields"],
            "clauses_detected_count": len(present_clauses),
            "high_risk_clauses": high_risk,
            "extraction_confidence": extracted["extraction_confidence"],
            "evidence_references": extracted["evidence_references"],
            "prompt_injection_flagged": sanitized["injection_detected"],
            "needs_human_review": extracted["needs_human_review"],
        }

        return self._record_execution(
            organization_id,
            user_id,
            "analyze_contract_document",
            {"document_id": document_id, "text_length": len(sanitized["clean_text"])},
            output,
            ["sanitize_prompt", "extract_contract_clauses", "check_missing_fields", "summarize_obligations"],
            requires_human_approval=extracted["needs_human_review"],
        )


class InvoiceProcessingAgent(BaseAgent):
    agent_name = "InvoiceProcessingAgent"
    allowed_tools = [
        "extract_invoice_fields",
        "match_purchase_order",
        "detect_duplicates_and_anomalies",
        "flag_discrepancies_for_human_approval",
    ]

    def run(
        self,
        organization_id: str,
        user_id: str,
        invoice_id: Optional[str] = None,
        document_id: Optional[str] = None,
        text: Optional[str] = None,
    ) -> Dict[str, Any]:
        db = get_db()
        tool_calls: List[str] = []

        if invoice_id:
            inv = db.invoices.find_one({"id": invoice_id, "organization_id": organization_id})
            if not inv:
                return self._record_execution(
                    organization_id,
                    user_id,
                    "process_invoice",
                    {"invoice_id": invoice_id},
                    {"error": "Invoice not found"},
                    [],
                    status="failed",
                )
            inv.pop("_id", None)
        else:
            pages = [{"page_number": 1, "text": text or ""}]
            if document_id:
                doc = db.documents.find_one({"id": document_id, "organization_id": organization_id})
                if doc:
                    pages = doc.get("pages", pages)
            extracted = extract_invoice_structured(pages)
            tool_calls.append("extract_invoice_fields")
            inv = {
                "id": None,
                "invoice_number": extracted.get("invoice_number") or "UNASSIGNED",
                "vendor_name": extracted.get("vendor_name") or "Unknown Vendor",
                "customer_name": extracted.get("customer_name") or "Unknown Customer",
                "po_number": extracted.get("po_number"),
                "issue_date": extracted.get("issue_date"),
                "due_date": extracted.get("due_date"),
                "currency": extracted.get("currency", "USD"),
                "tax_rate": 0.08,
                "total_amount": extracted.get("total_extracted") or 0.0,
                "items": extracted.get("items") or [],
            }

        po = None
        if inv.get("po_id"):
            po = db.purchase_orders.find_one({"id": inv["po_id"], "organization_id": organization_id})
        elif inv.get("po_number"):
            po = db.purchase_orders.find_one({"po_number": inv["po_number"], "organization_id": organization_id})
        if po:
            po.pop("_id", None)

        po_match = match_invoice_to_po(inv, po)
        tool_calls.append("match_purchase_order")

        existing = list(db.invoices.find({"organization_id": organization_id}, {"_id": 0}))
        dup_report = detect_duplicate_and_anomaly(inv, existing)
        tool_calls.append("detect_duplicates_and_anomalies")

        needs_approval = (
            not po_match["matched"]
            or dup_report["requires_human_review"]
        )

        if invoice_id:
            db.invoices.update_one(
                {"id": invoice_id, "organization_id": organization_id},
                {
                    "$set": {
                        "po_match_status": po_match["match_status"],
                        "po_discrepancies": po_match["discrepancies"],
                        "duplicate_status": dup_report["duplicate_status"],
                        "anomaly_flagged": dup_report["anomaly_flagged"],
                        "anomaly_score": dup_report["anomaly_score"],
                        "updated_at": datetime.now(timezone.utc),
                    }
                },
            )
            if needs_approval:
                create_notification(
                    organization_id=organization_id,
                    title=f"Invoice {inv.get('invoice_number')} flagged for review",
                    message=f"PO={po_match['match_status']}, Duplicate={dup_report['duplicate_status']}, Anomaly={dup_report['anomaly_flagged']}",
                    severity="warning",
                    category="invoice",
                    entity_type="invoice",
                    entity_id=invoice_id,
                )

        output = {
            "invoice_number": inv.get("invoice_number"),
            "po_match": po_match,
            "duplicate_and_anomaly": dup_report,
            "requires_human_approval": needs_approval,
        }
        return self._record_execution(
            organization_id,
            user_id,
            "process_invoice_validation",
            {"invoice_id": invoice_id, "document_id": document_id},
            output,
            tool_calls,
            requires_human_approval=needs_approval,
        )


class PaymentMonitoringAgent(BaseAgent):
    agent_name = "PaymentMonitoringAgent"
    allowed_tools = [
        "scan_due_dates",
        "calculate_outstanding_balances",
        "draft_payment_reminders_for_approval",
    ]

    def run(self, organization_id: str, user_id: str) -> Dict[str, Any]:
        db = get_db()
        today_str = date.today().isoformat()
        invoices = list(
            db.invoices.find(
                {"organization_id": organization_id, "status": {"$nin": ["Paid", "Draft"]}},
                {"_id": 0},
            )
        )

        newly_overdue: List[str] = []
        reminders_drafted: List[Dict[str, Any]] = []
        total_outstanding = 0.0
        overdue_total = 0.0
        partial_count = 0

        for inv in invoices:
            bal = float(inv.get("balance_due", inv.get("total_amount", 0.0)))
            total_outstanding += bal
            if inv.get("status") == "Partially Paid":
                partial_count += 1

            due = (inv.get("due_date") or "")[:10]
            if due and due < today_str and bal > 0:
                overdue_total += bal
                if inv.get("status") != "Overdue":
                    db.invoices.update_one(
                        {"id": inv["id"], "organization_id": organization_id},
                        {"$set": {"status": "Overdue", "updated_at": datetime.now(timezone.utc)}},
                    )
                    newly_overdue.append(inv["invoice_number"])

                if len(reminders_drafted) < 10:
                    reminders_drafted.append(
                        {
                            "invoice_id": inv["id"],
                            "invoice_number": inv["invoice_number"],
                            "customer_name": inv.get("customer_name"),
                            "balance_due": round(bal, 2),
                            "due_date": due,
                            "draft_message": (
                                f"Reminder (Pending Human Approval): Invoice {inv['invoice_number']} for "
                                f"{inv.get('currency', 'USD')} {bal:,.2f} was due on {due}. Please confirm remittance status."
                            ),
                            "approval_status": "PENDING_HUMAN_APPROVAL",
                        }
                    )

        if newly_overdue:
            create_notification(
                organization_id=organization_id,
                title=f"{len(newly_overdue)} invoice(s) marked Overdue",
                message=f"Invoices: {', '.join(newly_overdue[:5])}",
                severity="critical",
                category="payment",
            )

        output = {
            "open_invoices_scanned": len(invoices),
            "newly_marked_overdue": len(newly_overdue),
            "partially_paid_count": partial_count,
            "total_outstanding_balance": round(total_outstanding, 2),
            "total_overdue_balance": round(overdue_total, 2),
            "reminders_drafted_for_approval": reminders_drafted,
            "note": "Reminders are drafts only; human approval is required before external dispatch.",
        }
        return self._record_execution(
            organization_id,
            user_id,
            "monitor_payments_and_overdue",
            {"as_of_date": today_str},
            output,
            self.allowed_tools,
            requires_human_approval=len(reminders_drafted) > 0,
        )


class BusinessIntelligenceAgent(BaseAgent):
    agent_name = "BusinessIntelligenceAgent"
    allowed_tools = ["aggregate_revenue_metrics", "analyze_payment_trends", "detect_unusual_patterns"]

    def run(self, organization_id: str, user_id: str, query: Optional[str] = None) -> Dict[str, Any]:
        db = get_db()
        invoices = list(db.invoices.find({"organization_id": organization_id}, {"_id": 0}))
        contracts = list(db.contracts.find({"organization_id": organization_id}, {"_id": 0}))

        total_billed = round(sum(float(i.get("total_amount", 0.0)) for i in invoices), 2)
        total_collected = round(sum(float(i.get("paid_amount", 0.0)) for i in invoices), 2)
        outstanding = round(sum(float(i.get("balance_due", 0.0)) for i in invoices), 2)
        collection_rate = round((total_collected / total_billed) * 100, 2) if total_billed > 0 else 0.0

        monthly_rev: Dict[str, float] = {}
        for inv in invoices:
            month_key = (inv.get("issue_date") or "2026-01")[:7]
            monthly_rev[month_key] = round(monthly_rev.get(month_key, 0.0) + float(inv.get("total_amount", 0.0)), 2)

        disputed_or_dup = sum(
            1
            for i in invoices
            if i.get("status") == "Disputed"
            or i.get("duplicate_status") in ("CONFIRMED_DUPLICATE", "POTENTIAL_DUPLICATE")
            or i.get("anomaly_flagged")
        )
        expiring_contracts = sum(1 for c in contracts if c.get("status") == "Expiring Soon")

        output = {
            "query": query or "Generate executive revenue and risk summary",
            "total_contracts": len(contracts),
            "expiring_soon_contracts": expiring_contracts,
            "total_invoices": len(invoices),
            "total_billed_revenue": total_billed,
            "total_collected_revenue": total_collected,
            "outstanding_revenue": outstanding,
            "collection_rate_percent": collection_rate,
            "flagged_anomalies_and_disputes": disputed_or_dup,
            "monthly_revenue": dict(sorted(monthly_rev.items())),
            "executive_summary": (
                f"Portfolio tracks {len(contracts)} contracts and {len(invoices)} invoices totaling "
                f"${total_billed:,.2f} billed (${total_collected:,.2f} collected, {collection_rate}% rate). "
                f"{disputed_or_dup} invoices carry discrepancy/duplicate/anomaly alerts requiring human review."
            ),
        }
        return self._record_execution(
            organization_id,
            user_id,
            "generate_bi_report",
            {"query": query},
            output,
            self.allowed_tools,
            requires_human_approval=False,
        )


class WorkflowOrchestrator:
    """Coordinates multi-agent pipelines with explicit human approval checkpoints."""

    def __init__(self) -> None:
        self.contract_agent = ContractAnalysisAgent()
        self.invoice_agent = InvoiceProcessingAgent()
        self.payment_agent = PaymentMonitoringAgent()
        self.bi_agent = BusinessIntelligenceAgent()

    def run_workflow(
        self,
        organization_id: str,
        user_id: str,
        workflow_type: str,
        document_id: Optional[str] = None,
        contract_id: Optional[str] = None,
        invoice_id: Optional[str] = None,
        query: Optional[str] = None,
    ) -> Dict[str, Any]:
        steps_executed: List[Dict[str, Any]] = []

        if workflow_type == "contract_analysis":
            steps_executed.append(
                self.contract_agent.run(organization_id, user_id, document_id=document_id, contract_id=contract_id)
            )
        elif workflow_type == "invoice_validation":
            steps_executed.append(
                self.invoice_agent.run(organization_id, user_id, invoice_id=invoice_id, document_id=document_id)
            )
        elif workflow_type == "payment_monitoring":
            steps_executed.append(self.payment_agent.run(organization_id, user_id))
        elif workflow_type == "bi_report":
            steps_executed.append(self.bi_agent.run(organization_id, user_id, query=query))
        else:
            # full_revenue_pipeline
            if document_id or contract_id:
                steps_executed.append(
                    self.contract_agent.run(organization_id, user_id, document_id=document_id, contract_id=contract_id)
                )
            if invoice_id or document_id:
                steps_executed.append(
                    self.invoice_agent.run(organization_id, user_id, invoice_id=invoice_id, document_id=document_id)
                )
            steps_executed.append(self.payment_agent.run(organization_id, user_id))
            steps_executed.append(self.bi_agent.run(organization_id, user_id, query=query))

        log_audit_event(
            organization_id=organization_id,
            user_id=user_id,
            action="AGENT_WORKFLOW_EXECUTED",
            entity_type="workflow",
            entity_id=workflow_type,
            details={"steps": [s["agent_name"] for s in steps_executed]},
        )

        return {
            "workflow_type": workflow_type,
            "steps_count": len(steps_executed),
            "human_approval_required": any(s.get("requires_human_approval") for s in steps_executed),
            "executions": steps_executed,
        }
