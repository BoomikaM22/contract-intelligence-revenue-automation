# Datasets Directory

This directory contains raw downloaded datasets, cleaned/processed datasets, and generated synthetic business datasets for the **AI-Powered Contract Intelligence and Revenue Automation Assistant**.

## Structure

- `raw/` — Raw downloaded public datasets (e.g., CUAD, CORD sample). Ignored by git to avoid committing large archives.
- `processed/` — Cleaned, normalized JSON/JSONL/CSV datasets derived from public sources (e.g., CUAD 41 clause categories and contract texts).
- `synthetic/` — Reproducibly generated synthetic commercial contracts, invoices, purchase orders, payment records, vendors, customers, and discrepancy scenarios (`Faker` + `Pandas`).

> **Note:** All records in `datasets/synthetic/` are 100% synthetic and explicitly tagged with `is_synthetic: true`. They must never be represented as real business transactions.

See `docs/DATA_SOURCES.md` for full licensing, provenance, and preprocessing details.
