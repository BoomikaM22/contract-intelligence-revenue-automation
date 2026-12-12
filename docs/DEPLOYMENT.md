# Production Deployment Guide

This application is architected for zero-cost local development and seamless cloud deployment across Vercel, Render / AWS EC2, MongoDB Atlas, Qdrant Cloud, and AWS S3.

---

## 1. Architecture Overview

- **Frontend:** React + Vite + Tailwind CSS → **Vercel**
- **Backend:** FastAPI + Python 3.11 + Uvicorn → **Render** (Docker or Python native) or **AWS EC2**
- **Application Database:** **MongoDB Atlas** (Free M0 cluster or dedicated)
- **Relational Financial Ledger:** **PostgreSQL** (Render Postgres / Supabase / RDS) via `DATABASE_URL`
- **Vector Database:** **Qdrant Cloud** (`VECTOR_STORE_PROVIDER=qdrant`) or persistent **ChromaDB** volume
- **Document Storage:** **AWS S3** (`STORAGE_BACKEND=s3`)

---

## 2. Frontend Deployment on Vercel

1. Import the repository into Vercel with **Root Directory** set to `frontend`.
2. Build command: `npm run build` | Output directory: `dist`.
3. Set Environment Variable in Vercel:
   - `VITE_API_URL=https://<your-backend-domain>/api`
4. `frontend/vercel.json` is preconfigured for React Router SPA rewrites and security headers.

---

## 3. Backend Deployment on Render

1. Create a **Web Service** on Render pointing to `backend/` (or deploy using `render.yaml` Blueprint at repository root).
2. Configure Environment Variables (never commit `.env`):
   - `ENVIRONMENT=production`
   - `DEBUG=false`
   - `SECRET_KEY=<64-char-cryptographic-secret>`
   - `MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`
   - `MONGODB_DB_NAME=contract_intelligence`
   - `DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<db>`
   - `VECTOR_STORE_PROVIDER=qdrant`
   - `QDRANT_URL=https://<cluster>.qdrant.io`
   - `QDRANT_API_KEY=<qdrant-api-key>`
   - `STORAGE_BACKEND=s3`
   - `AWS_ACCESS_KEY_ID=<key>`
   - `AWS_SECRET_ACCESS_KEY=<secret>`
   - `AWS_REGION=us-east-1`
   - `AWS_S3_BUCKET=<bucket-name>`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
3. Health Check Path: `/health`

---

## 4. AWS EC2 Deployment (Alternative Backend Host)

```bash
# On Ubuntu 24.04 EC2 instance (t3.medium or larger recommended)
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 nginx certbot python3-certbot-nginx
git clone https://github.com/<your-username>/contract-intelligence-revenue-automation.git
cd contract-intelligence-revenue-automation
cp .env.example .env
# Edit .env with production secrets, MongoDB Atlas URI, Qdrant Cloud, and S3 bucket
sudo docker compose up -d --build
# Configure Nginx reverse proxy on port 443 with Let's Encrypt TLS
sudo certbot --nginx -d api.yourdomain.com
```

---

## 5. Production Security Checklist

- Rotate `SECRET_KEY` (minimum 32 random bytes).
- Restrict `CORS_ORIGINS` strictly to your deployed Vercel domain.
- Enable MongoDB Atlas IP Allowlist / VPC Peering and TLS (`mongodb+srv://`).
- Block public access on the AWS S3 bucket; serve documents only via authenticated backend APIs.
- Keep `LLM_PROVIDER=local` unless an authorized `OPENAI_API_KEY` or `GROQ_API_KEY` is configured in Render/EC2 secrets.
