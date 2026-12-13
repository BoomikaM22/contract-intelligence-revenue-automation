"""Application settings loaded from environment variables."""
import os
from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[3]
IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV"))
RUNTIME_WRITABLE_DIR = Path("/tmp") if IS_VERCEL else BASE_DIR


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "AI-Powered Contract Intelligence & Revenue Automation Assistant"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "production" if IS_VERCEL else "development"
    DEBUG: bool = not IS_VERCEL
    API_V1_PREFIX: str = "/api"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,https://contract-intelligence-revenue-autom.vercel.app,https://contract-intelligence-revenue-automation-foresight7.vercel.app"

    # Auth / Security
    SECRET_KEY: str = "dev-secret-key-change-in-production-min-32-chars-9f8a7b6c"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # MongoDB
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "contract_intelligence"
    USE_MONGOMOCK: bool = False

    # Relational Ledger (SQLAlchemy: SQLite locally, PostgreSQL in production)
    DATABASE_URL: str = f"sqlite:///{RUNTIME_WRITABLE_DIR / 'contract_ledger.db'}"

    # Vector Store
    VECTOR_STORE_PROVIDER: str = "memory" if IS_VERCEL else "chromadb"  # chromadb | qdrant | memory
    CHROMA_PERSIST_DIR: str = str(RUNTIME_WRITABLE_DIR / "chroma_db")
    QDRANT_URL: str = ""
    QDRANT_API_KEY: str = ""

    # AI / Embeddings / Optional LLM
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    LLM_PROVIDER: str = "local"  # local | openai | groq | huggingface
    OPENAI_API_KEY: str = ""
    OPENAI_MODEL: str = "gpt-4o-mini"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.1-8b-instant"
    HUGGINGFACE_API_TOKEN: str = ""

    # Storage
    STORAGE_BACKEND: str = "local"  # local | s3
    UPLOAD_DIR: str = str(RUNTIME_WRITABLE_DIR / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 20
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = "us-east-1"
    AWS_S3_BUCKET: str = ""

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = 120

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if IS_VERCEL and settings.MONGODB_URI == "mongodb://localhost:27017":
        settings.USE_MONGOMOCK = True
    return settings
