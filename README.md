# ContractIQ — AI-Powered Contract Intelligence & Revenue Automation Assistant

An enterprise full-stack AI platform for commercial contract analysis, hybrid RAG document intelligence, 3-way invoice-to-PO validation, duplicate/anomaly detection, payment monitoring, and human-approved revenue automation.

> **Safety & Financial Governance:** All financial actions (invoice approval, payment recording, reminder dispatch) enforce explicit human approval. AI agents never execute autonomous bank transfers or financial transactions.

---

## Problem Statement

Finance, legal, and revenue operations teams spend excessive manual effort reading lengthy commercial contracts, tracking renewal and payment deadlines, cross-checking vendor invoices against purchase orders, and catching duplicate or mispriced bills. **ContractIQ** unifies OCR/document ingestion, CUAD-aligned clause extraction, hybrid RAG question answering with page citations, and deterministic revenue validation behind a modern SaaS dashboard.

---

## Key Features

- **Multi-Format Document Ingestion & OCR:** Supports PDF (PyMuPDF + automatic Tesseract OCR fallback for scanned pages), DOCX, TXT, PNG, and JPG with SHA-256 checksums and prompt-injection sanitization.
- **Contract Intelligence (41 CUAD Clause Categories):** Extracts contract metadata, effective/expiry dates, payment terms, obligations, missing-field flags, confidence scores, and evidence snippets without fabricating missing values.
- **Hybrid RAG Document Assistant:** Combines SentenceTransformer embeddings (`all-MiniLM-L6-v2`), ChromaDB/Qdrant vector search, and keyword re-ranking with strict organization isolation and page-level source citations.
- **4 Specialized AI Agents + Orchestrator:**
  1. `ContractAnalysisAgent` — clause & obligation extraction + missing-field flagging
  2. `InvoiceProcessingAgent` — structured invoice extraction + PO matching + duplicate/anomaly screening
  3. `PaymentMonitoringAgent` — overdue detection + outstanding balance tracking + approval-gated reminder drafts
  4. `BusinessIntelligenceAgent` — revenue KPIs, monthly trends, and executive reports
- **Invoice Management & PO Matching:** Deterministic backend arithmetic (`subtotal`, `tax_amount`, `total_amount`, `balance_due`), 3-way PO comparison (quantity, unit price, tax, currency, vendor), and ReportLab PDF invoice export.
- **Duplicate & Anomaly Detection:** Distinguishes `CONFIRMED_DUPLICATE`, `POTENTIAL_DUPLICATE`, and `IsolationForest` statistical anomalies with live Precision / Recall / F1 evaluation.
- **15-Page React SaaS Dashboard:** Built with React, Vite, Tailwind CSS, and Recharts connected exclusively to live backend database APIs.

---

## System Architecture

```mermaid
flowchart LR
    U[Enterprise User] --> FE[React + Vite + Tailwind + Recharts]
    FE -->|JWT REST API| API[FastAPI Backend]
    API --> AUTH[JWT + RBAC + SlowAPI + Prompt Sanitizer]
    API --> DOC[Document Processor: PyMuPDF + DOCX + Tesseract OCR]
    DOC --> RAG[Hybrid RAG: LangChain + MiniLM + ChromaDB / Qdrant]
    API --> AGT[Multi-Agent Workflow Orchestrator]
    AGT --> CA[Contract Analysis Agent]
    AGT --> IA[Invoice Processing Agent]
    AGT --> PA[Payment Monitoring Agent]
    AGT --> BI[Business Intelligence Agent]
    API --> INV[Invoice / PO Match / IsolationForest Engine]
    API --> MDB[(MongoDB: Contracts, Invoices, Users, Audit)]
    API --> SQL[(PostgreSQL / SQLite: ACID Financial Ledger)]
    DOC --> S3[(Local Storage / AWS S3)]
```

---

## Database Entity-Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ USERS : employs
    ORGANIZATIONS ||--o{ DOCUMENTS : owns
    ORGANIZATIONS ||--o{ CONTRACTS : manages
    ORGANIZATIONS ||--o{ PURCHASE_ORDERS : issues
    ORGANIZATIONS ||--o{ INVOICES : tracks
    DOCUMENTS ||--o| CONTRACTS : extracts
    CONTRACTS ||--o{ PURCHASE_ORDERS : governs
    CONTRACTS ||--o{ INVOICES : bills_under
    PURCHASE_ORDERS ||--o{ INVOICES : validates
    INVOICES ||--o{ PAYMENTS : receives
    INVOICES ||--o{ LEDGER_ENTRIES : reconciles
    USERS ||--o{ AUDIT_LOGS : triggers
```

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python 3.11, FastAPI, Pydantic v2, SQLAlchemy, PyJWT, bcrypt, SlowAPI |
| **AI / ML / RAG** | LangChain, Hugging Face Transformers, Sentence Transformers (`all-MiniLM-L6-v2`), ChromaDB, Qdrant, scikit-learn (`IsolationForest`) |
| **Document & OCR** | PyMuPDF (`fitz`), `python-docx`, `pytesseract` (Tesseract 5), Pillow, ReportLab |
| **Databases** | MongoDB (application documents), ChromaDB / Qdrant (vectors), PostgreSQL / SQLite (ACID ledger) |
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts, React Router, Axios, Lucide Icons |
| **DevOps & Cloud** | Docker, Docker Compose, GitHub, Vercel (frontend), Render / AWS EC2 (backend), MongoDB Atlas, Qdrant Cloud, AWS S3 |

---

## Dataset Sources & Licensing

See [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md) for full provenance and preprocessing details:

- **CUAD (Contract Understanding Atticus Dataset):** 510 commercial contracts, 41 clause categories, 13,823 positive spans — **CC BY 4.0**.
- **CORD v2 (Test Sample):** 50 receipt OCR & semantic parsing examples — **CC BY 4.0**.
- **DocILE:** Access requires manual Dataset Access Request approval via Rossum; not bypassed or downloaded automatically.
- **Synthetic Business Dataset (`datasets/synthetic/`):** 100 contracts, 500 invoices, 150 POs, 300 payments, 50 vendors, 30 customers, and 100 discrepancy scenarios generated reproducibly via `scripts/generate_synthetic_data.py` (all tagged `is_synthetic: true`).

---

## Local Setup & Quickstart

### 1. Start MongoDB (macOS Homebrew)
```bash
/opt/homebrew/bin/mongod --config /opt/homebrew/etc/mongod.conf --fork
```

### 2. Generate Synthetic Datasets & Process CUAD/CORD
```bash
cd contract-intelligence-revenue-automation
backend/.venv/bin/python scripts/process_datasets.py
backend/.venv/bin/python scripts/generate_synthetic_data.py
```

### 3. Run Backend (FastAPI)
```bash
cp .env.example .env
cd backend
.venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
API docs available at `http://localhost:8000/docs`.

### 4. Run Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Click **Fill Demo Workspace Credentials** on the Login page (`demo@contractiq.ai` / `DemoPass123!`) to explore pre-seeded synthetic records, or register a fresh organization.

### 5. Docker Compose (Production / Containerized Hosts)
```bash
cp .env.example .env
docker compose up --build -d
```

---

## API Reference Summary

- **Auth & Settings:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET/PUT /api/settings`
- **Documents:** `POST /api/documents/upload`, `GET /api/documents`, `GET /api/documents/{id}`, `DELETE /api/documents/{id}`
- **Contracts:** `POST /api/contracts`, `GET /api/contracts`, `GET /api/contracts/{id}`, `PUT /api/contracts/{id}`, `GET /api/contracts/cuad-catalog`
- **Purchase Orders:** `POST /api/purchase-orders`, `GET /api/purchase-orders`, `GET /api/purchase-orders/{id}`
- **Invoices:** `POST /api/invoices`, `GET /api/invoices`, `GET /api/invoices/{id}`, `PUT /api/invoices/{id}`, `POST /api/invoices/{id}/approve`, `GET /api/invoices/{id}/pdf`, `GET /api/invoices/detection-metrics`
- **Payments:** `POST /api/payments`, `GET /api/payments`
- **AI & Agents:** `POST /api/ai/chat`, `POST /api/ai/analyze-contract`, `POST /api/ai/process-invoice`, `POST /api/ai/agent-workflow`, `GET /api/ai/executions`
- **Analytics & Governance:** `GET /api/analytics/dashboard`, `GET /api/analytics/revenue`, `GET /api/analytics/invoices`, `GET /api/notifications`, `GET /api/audit-logs`, `GET /health`

---

## Testing & Model Evaluation

```bash
# Backend Pytest Suite
cd backend && .venv/bin/pytest -v

# Frontend Vitest Suite
cd frontend && npm test

# Duplicate & CUAD Evaluation Script
backend/.venv/bin/python scripts/evaluate_models.py
```

---

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for Vercel (`frontend/vercel.json`), Render (`render.yaml`), AWS EC2, MongoDB Atlas, Qdrant Cloud, and AWS S3 setup instructions.

---

## Future Improvements

- Fine-tune a DeBERTa/Longformer clause span model on `CUADv1.json` for sub-sentence span F1 improvement.
- Integrate DocILE invoice layout annotations upon authorized dataset access.
- Add webhook-based ERP connectors (NetSuite, QuickBooks, Stripe) behind human approval queues.
