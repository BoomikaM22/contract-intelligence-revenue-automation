"""Evaluate duplicate invoice detection (Precision/Recall/F1) and CUAD clause extraction on processed datasets."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.services.extraction_service import extract_contract_structured
from app.services.invoice_service import detect_duplicate_and_anomaly, evaluate_detection_metrics


def evaluate_duplicate_detection() -> dict:
    inv_path = ROOT / "datasets" / "synthetic" / "invoices.json"
    invoices = json.loads(inv_path.read_text(encoding="utf-8"))
    y_true = []
    y_pred = []
    for idx, inv in enumerate(invoices):
        is_dup = 1 if inv.get("scenario_label") == "duplicate_invoice" else 0
        res = detect_duplicate_and_anomaly(inv, invoices[:idx], run_anomaly_model=False)
        pred_dup = 1 if res["duplicate_status"] in ("CONFIRMED_DUPLICATE", "POTENTIAL_DUPLICATE") else 0
        y_true.append(is_dup)
        y_pred.append(pred_dup)
    metrics = evaluate_detection_metrics(y_true, y_pred)
    metrics["total_invoices_evaluated"] = len(invoices)
    return metrics


def evaluate_cuad_sample(limit: int = 25) -> dict:
    cuad_path = ROOT / "datasets" / "processed" / "cuad_contracts_processed.jsonl"
    detected_counts = []
    gt_counts = []
    with open(cuad_path, "r", encoding="utf-8") as f:
        for i, line in enumerate(f):
            if i >= limit:
                break
            row = json.loads(line)
            res = extract_contract_structured([{"page_number": 1, "text": row["full_text"]}], row["contract_title"])
            present = sum(1 for c in res["clauses"] if c["present"])
            detected_counts.append(present)
            gt_counts.append(row["clause_count"])
    return {
        "contracts_sampled": len(detected_counts),
        "avg_gt_clauses_per_contract": round(sum(gt_counts) / max(1, len(gt_counts)), 2),
        "avg_detected_clauses_per_contract": round(sum(detected_counts) / max(1, len(detected_counts)), 2),
    }


if __name__ == "__main__":
    dup_metrics = evaluate_duplicate_detection()
    cuad_metrics = evaluate_cuad_sample()
    print("Duplicate Detection Metrics:", json.dumps(dup_metrics, indent=2))
    print("CUAD Clause Extraction Sample:", json.dumps(cuad_metrics, indent=2))
