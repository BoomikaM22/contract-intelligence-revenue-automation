"""MongoDB connection, collection handles, and index initialization."""
import logging
from typing import Optional

from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database

from app.core.config import get_settings

logger = logging.getLogger("contractiq.mongo")

_client: Optional[MongoClient] = None
_db: Optional[Database] = None


def init_mongo(use_mock: Optional[bool] = None) -> Database:
    global _client, _db
    settings = get_settings()
    mock_mode = settings.USE_MONGOMOCK if use_mock is None else use_mock

    if mock_mode:
        import mongomock
        _client = mongomock.MongoClient()
        _db = _client[settings.MONGODB_DB_NAME]
        logger.info("Initialized MongoDB using mongomock in-memory backend")
    else:
        _client = MongoClient(settings.MONGODB_URI, serverSelectionTimeoutMS=5000)
        _db = _client[settings.MONGODB_DB_NAME]
        _client.admin.command("ping")
        logger.info("Connected to MongoDB at %s (db=%s)", settings.MONGODB_URI, settings.MONGODB_DB_NAME)

    ensure_indexes(_db)
    return _db


def get_db() -> Database:
    global _db
    if _db is None:
        return init_mongo()
    return _db


def close_mongo() -> None:
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def ensure_indexes(db: Database) -> None:
    """Create indexes for performance, uniqueness, and organization isolation."""
    db.users.create_index([("email", ASCENDING)], unique=True)
    db.users.create_index([("id", ASCENDING)], unique=True)
    db.users.create_index([("organization_id", ASCENDING)])

    db.organizations.create_index([("id", ASCENDING)], unique=True)
    db.customers.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.vendors.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)

    db.documents.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.documents.create_index([("organization_id", ASCENDING), ("sha256", ASCENDING)])
    db.documents.create_index([("uploaded_by", ASCENDING)])

    db.contracts.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.contracts.create_index([("organization_id", ASCENDING), ("contract_number", ASCENDING)])
    db.contracts.create_index([("organization_id", ASCENDING), ("expiry_date", ASCENDING)])

    db.purchase_orders.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.purchase_orders.create_index([("organization_id", ASCENDING), ("po_number", ASCENDING)])

    db.invoices.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.invoices.create_index([("organization_id", ASCENDING), ("invoice_number", ASCENDING)])
    db.invoices.create_index([("organization_id", ASCENDING), ("status", ASCENDING)])
    db.invoices.create_index([("organization_id", ASCENDING), ("due_date", ASCENDING)])

    db.payments.create_index([("organization_id", ASCENDING), ("id", ASCENDING)], unique=True)
    db.payments.create_index([("organization_id", ASCENDING), ("invoice_id", ASCENDING)])

    db.notifications.create_index([("organization_id", ASCENDING), ("created_at", DESCENDING)])
    db.audit_logs.create_index([("organization_id", ASCENDING), ("timestamp", DESCENDING)])
    db.agent_executions.create_index([("organization_id", ASCENDING), ("created_at", DESCENDING)])
