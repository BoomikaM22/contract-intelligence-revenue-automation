"""Process downloaded CUAD and CORD datasets into clean structured JSON/JSONL files."""
import csv
import json
import re
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parents[1]
RAW_CUAD = ROOT / "datasets" / "raw" / "cuad"
RAW_CORD = ROOT / "datasets" / "raw" / "cord"
PROCESSED = ROOT / "datasets" / "processed"
PROCESSED.mkdir(parents=True, exist_ok=True)


def clean_contract_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_category_name(question: str) -> str:
    m = re.search(r'related to\s+"([^"]+)"', question)
    if m:
        return m.group(1).strip()
    return question.strip()


def process_cuad() -> Dict[str, Any]:
    cuad_path = RAW_CUAD / "CUADv1.json"
    if not cuad_path.exists():
        raise FileNotFoundError(f"Missing CUADv1.json at {cuad_path}")

    with open(cuad_path, "r", encoding="utf-8") as f:
        raw = json.load(f)

    # Load official category descriptions
    cat_desc_path = RAW_CUAD / "category_descriptions.csv"
    categories_catalog: List[Dict[str, str]] = []
    if cat_desc_path.exists():
        with open(cat_desc_path, "r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                vals = list(row.values())
                if vals:
                    categories_catalog.append(
                        {
                            "category": vals[0].replace("Category:", "").strip(),
                            "description": vals[1].replace("Description:", "").strip() if len(vals) > 1 else "",
                            "answer_format": vals[2].replace("Answer Format:", "").strip() if len(vals) > 2 else "",
                            "group": vals[3].replace("Group:", "").strip() if len(vals) > 3 else "",
                        }
                    )

    contracts_out = PROCESSED / "cuad_contracts_processed.jsonl"
    category_counts: Dict[str, int] = {}
    total_contracts = 0
    total_positive_spans = 0

    with open(contracts_out, "w", encoding="utf-8") as out_f:
        for entry in raw.get("data", []):
            title = entry.get("title", "unknown")
            paragraphs = entry.get("paragraphs", [])
            if not paragraphs:
                continue
            context = clean_contract_text(paragraphs[0].get("context", ""))
            clauses_found: Dict[str, List[Dict[str, Any]]] = {}

            for qa in paragraphs[0].get("qas", []):
                cat = extract_category_name(qa.get("question", ""))
                category_counts.setdefault(cat, 0)
                if not qa.get("is_impossible", False) and qa.get("answers"):
                    category_counts[cat] += 1
                    total_positive_spans += len(qa["answers"])
                    clauses_found[cat] = [
                        {
                            "text": ans.get("text", ""),
                            "answer_start": ans.get("answer_start", -1),
                        }
                        for ans in qa["answers"]
                    ]

            record = {
                "contract_title": title,
                "char_length": len(context),
                "text_excerpt": context[:4000],
                "full_text": context,
                "clause_categories_present": sorted(clauses_found.keys()),
                "clause_count": len(clauses_found),
                "clauses": clauses_found,
                "source": "CUADv1",
                "is_synthetic": False,
            }
            out_f.write(json.dumps(record, ensure_ascii=False) + "\n")
            total_contracts += 1

    with open(PROCESSED / "cuad_clauses_catalog.json", "w", encoding="utf-8") as f:
        json.dump(
            {
                "total_categories": len(category_counts),
                "categories": categories_catalog,
                "positive_contract_counts": category_counts,
            },
            f,
            indent=2,
        )

    summary = {
        "total_contracts": total_contracts,
        "total_categories": len(category_counts),
        "total_positive_clause_spans": total_positive_spans,
        "output_file": str(contracts_out.relative_to(ROOT)),
    }
    with open(PROCESSED / "cuad_summary.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    return summary


def process_cord_sample() -> Dict[str, Any]:
    cord_path = RAW_CORD / "cord_v2_test_sample.json"
    if not cord_path.exists():
        return {"skipped": True, "reason": "cord_v2_test_sample.json not found"}

    with open(cord_path, "r", encoding="utf-8") as f:
        raw = json.load(f)

    out_path = PROCESSED / "cord_receipts_eval.jsonl"
    count = 0
    with open(out_path, "w", encoding="utf-8") as out_f:
        for idx, item in enumerate(raw.get("rows", [])):
            row = item.get("row", {})
            gt_raw = row.get("ground_truth", "{}")
            try:
                gt = json.loads(gt_raw) if isinstance(gt_raw, str) else gt_raw
            except json.JSONDecodeError:
                gt = {}
            gt_parse = gt.get("gt_parse", {})
            valid_lines = gt.get("valid_line", [])
            ocr_text_lines = []
            for vl in valid_lines:
                words = [w.get("text", "") for w in vl.get("words", []) if w.get("text")]
                if words:
                    ocr_text_lines.append(" ".join(words))
            record = {
                "receipt_id": f"cord_test_{idx:04d}",
                "ocr_text": "\n".join(ocr_text_lines),
                "gt_parse": gt_parse,
                "source": "CORD-v2 (test sample)",
                "is_synthetic": False,
            }
            out_f.write(json.dumps(record, ensure_ascii=False) + "\n")
            count += 1

    return {"total_receipts": count, "output_file": str(out_path.relative_to(ROOT))}


if __name__ == "__main__":
    cuad_stats = process_cuad()
    cord_stats = process_cord_sample()
    print("CUAD processed:", json.dumps(cuad_stats, indent=2))
    print("CORD processed:", json.dumps(cord_stats, indent=2))
