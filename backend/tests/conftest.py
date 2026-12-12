"""Pytest fixtures for isolated backend unit and integration testing."""
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ["USE_MONGOMOCK"] = "true"
os.environ["VECTOR_STORE_PROVIDER"] = "memory"
os.environ["DISABLE_MODEL_DOWNLOAD"] = "true"
os.environ["RATE_LIMIT_PER_MINUTE"] = "10000"


@pytest.fixture(scope="function")
def client(tmp_path):
    os.environ["DATABASE_URL"] = f"sqlite:///{tmp_path / 'test_ledger.db'}"
    os.environ["UPLOAD_DIR"] = str(tmp_path / "uploads")

    from app.core.config import get_settings
    get_settings.cache_clear()

    from app.database.mongo import close_mongo, init_mongo
    from app.database.sql_ledger import init_sql_ledger
    import app.rag.vector_store as vs_mod

    vs_mod._vector_store = None
    close_mongo()
    init_mongo(use_mock=True)
    init_sql_ledger(os.environ["DATABASE_URL"])

    from main import app
    with TestClient(app) as tc:
        yield tc

    close_mongo()
    get_settings.cache_clear()
