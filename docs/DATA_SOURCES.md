# Dataset Sources, Provenance, and Licensing

**Download & Generation Date:** 2026-12-12

---

## 1. CUAD (Contract Understanding Atticus Dataset)

- **Official Repository:** https://github.com/TheAtticusProject/cuad
- **Official Website:** https://www.atticusprojectai.org/cuad/
- **Hugging Face:** https://huggingface.co/datasets/theatticusproject/cuad
- **Download Source Used:** `https://raw.githubusercontent.com/The-Atticus-Project/cuad/main/data.zip` and `category_descriptions.csv`
- **File Format:** SQuAD v2.0 JSON (`CUADv1.json`, `train_separate_questions.json`, `test.json`) + CSV (`category_descriptions.csv`)
- **License:** Creative Commons Attribution 4.0 International (**CC BY 4.0**)
- **Usage:** Commercial contract clause taxonomy (41 clause categories), clause extraction benchmarking, and reference contract corpus.
- **Preprocessing Performed:**
  - Unpacked `data.zip` into `datasets/raw/cuad/`.
  - Executed `scripts/process_datasets.py` to normalize whitespace, parse SQuAD QA annotations into structured per-contract clause mappings, and export:
    - `datasets/processed/cuad_contracts_processed.jsonl` (510 contracts, 41 clause categories, 13,823 positive annotated spans)
    - `datasets/processed/cuad_clauses_catalog.json`
    - `datasets/processed/cuad_summary.json`

---

## 2. DocILE (Document Information Localization and Extraction)

- **Official Source:** https://docile.rossum.ai/
- **Official Repository:** https://github.com/rossumai/docile
- **Access Requirements:** Controlled access — requires submitting the official Dataset Access Request Google Form (`https://forms.gle/poJqGXrxoftWrUsc8`) for research use.
- **Status:** **Not downloaded** — access request form was not submitted autonomously because user authorization and manual form submission are required. No access controls were bypassed.
- **Mitigation:** Invoice & line-item extraction workflows are developed and evaluated using the reproducible synthetic business invoice dataset (`datasets/synthetic/invoices.json`) and CORD v2 receipt annotations.

---

## 3. CORD (Consolidated Receipt Dataset for Post-OCR Parsing)

- **Official Repository:** https://github.com/clovaai/cord
- **Hugging Face Dataset:** `naver-clova-ix/cord-v2`
- **Download Source Used:** Hugging Face Datasets Server API (`test` split, 50-sample slice: `datasets/raw/cord/cord_v2_test_sample.json`) + `LICENSE-CC-BY`
- **File Format:** JSON (`gt_parse` and `valid_line` OCR word/line annotations)
- **License:** Creative Commons Attribution 4.0 International (**CC BY 4.0**)
- **Usage:** Optional post-OCR receipt parsing evaluation dataset.
- **Preprocessing Performed:**
  - Extracted line-level OCR text and structured `gt_parse` targets via `scripts/process_datasets.py` into `datasets/processed/cord_receipts_eval.jsonl` (50 receipts).

---

## 4. Synthetic Business Dataset (Faker + Pandas)

- **Generator Script:** `scripts/generate_synthetic_data.py` (deterministic seed `42`)
- **File Formats:** JSON and CSV in `datasets/synthetic/`
- **License:** Project MIT / Open Source (100% synthetic data)
- **Records Generated:**
  - `vendors.json` / `.csv`: **50** vendors
  - `customers.json` / `.csv`: **30** customers
  - `contracts.json` / `.csv`: **100** commercial contracts (Active, Expiring Soon, Expired)
  - `purchase_orders.json` / `.csv`: **150** purchase orders linked to contracts
  - `invoices.json` / `.csv`: **500** invoices (220 Paid, 80 Partially Paid, 60 Current Unpaid, 40 Overdue, 100 Discrepancy scenarios)
  - `payments.json` / `.csv`: **300** payment records with referential integrity
  - `discrepancy_scenarios.json` / `.csv`: **100** labeled discrepancy scenarios (20 duplicate invoices, 20 incorrect amounts, 20 missing POs, 20 expired contracts / incorrect payment terms, 20 tax discrepancies)
- **Data Integrity Disclaimer:** Every generated record includes `"is_synthetic": true` and must never be represented as real financial or customer transaction data.
