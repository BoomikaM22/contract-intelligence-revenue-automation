"""FastAPI application entrypoint for AI-Powered Contract Intelligence & Revenue Automation Assistant."""
import os
from contextlib import asynccontextmanager
from typing import Any, Dict

from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api import ai, analytics, auth, contracts, documents, invoices, payments, purchase_orders
from app.core.config import get_settings
from app.core.logging_config import setup_logging
from app.core.security import get_current_user
from app.database.mongo import close_mongo, get_db, init_mongo
from app.database.sql_ledger import init_sql_ledger
from app.services.seed_service import ensure_demo_workspace_seeded, seed_organization_from_synthetic

settings = get_settings()
logger = setup_logging(settings.DEBUG)
limiter = Limiter(key_func=get_remote_address, default_limits=[f"{settings.RATE_LIMIT_PER_MINUTE}/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting ContractIQ backend (%s)", settings.ENVIRONMENT)
    init_mongo()
    init_sql_ledger()
    try:
        ensure_demo_workspace_seeded()
    except Exception as exc:
        logger.warning("Demo workspace seed skipped or partial: %s", exc)
    yield
    close_mongo()
    logger.info("Shutting down ContractIQ backend")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Enterprise API for contract intelligence, CUAD clause extraction, hybrid RAG Q&A, "
        "multi-agent revenue automation, PO matching, and duplicate/anomaly detection."
    ),
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


_serverless_bootstrapped = False


@app.middleware("http")
async def ensure_serverless_bootstrap(request: Request, call_next):
    global _serverless_bootstrapped
    if not _serverless_bootstrapped and (os.getenv("VERCEL") or os.getenv("VERCEL_ENV")):
        init_mongo()
        init_sql_ledger()
        try:
            ensure_demo_workspace_seeded()
        except Exception as exc:
            logger.warning("Serverless demo bootstrap partial: %s", exc)
        _serverless_bootstrapped = True
    return await call_next(request)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.get("/health", tags=["Health"])
def health_check():
    mongo_ok = False
    try:
        db = get_db()
        db.command("ping")
        mongo_ok = True
    except Exception:
        mongo_ok = False
    return {
        "status": "healthy" if mongo_ok else "degraded",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "mongodb": "connected" if mongo_ok else "disconnected",
        "database_mode": "mongomock_ephemeral" if settings.USE_MONGOMOCK else "mongodb",
    }


@app.post("/api/demo/seed-my-org", tags=["Demo"])
def seed_current_org(current_user: Dict[str, Any] = Depends(get_current_user)):
    """Seed the authenticated user's organization with synthetic business records for exploration."""
    return seed_organization_from_synthetic(
        organization_id=current_user["organization_id"],
        user_id=current_user["id"],
    )


prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(documents.router, prefix=prefix)
app.include_router(contracts.router, prefix=prefix)
app.include_router(purchase_orders.router, prefix=prefix)
app.include_router(invoices.router, prefix=prefix)
app.include_router(payments.router, prefix=prefix)
app.include_router(ai.router, prefix=prefix)
app.include_router(analytics.router, prefix=prefix)
