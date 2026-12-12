"""SQLAlchemy relational financial ledger for ACID payment and invoice reconciliation."""
from datetime import datetime, timezone
from typing import Generator

from sqlalchemy import Column, DateTime, Float, Integer, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


class LedgerEntry(Base):
    __tablename__ = "ledger_entries"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    organization_id = Column(String(64), index=True, nullable=False)
    invoice_id = Column(String(64), index=True, nullable=False)
    invoice_number = Column(String(64), index=True, nullable=False)
    entry_type = Column(String(32), nullable=False)  # INVOICE_ISSUED | PAYMENT_RECORDED | ADJUSTMENT
    amount = Column(Float, nullable=False)
    currency = Column(String(8), default="USD", nullable=False)
    balance_after = Column(Float, nullable=False)
    reference = Column(String(128), nullable=True)
    recorded_by = Column(String(64), nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


_engine = None
_SessionLocal = None


def init_sql_ledger(database_url: str | None = None):
    global _engine, _SessionLocal
    url = database_url or get_settings().DATABASE_URL
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    _engine = create_engine(url, connect_args=connect_args, future=True)
    _SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)
    Base.metadata.create_all(bind=_engine)
    return _engine


def get_sql_session() -> Generator[Session, None, None]:
    global _SessionLocal
    if _SessionLocal is None:
        init_sql_ledger()
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()


def record_ledger_entry(
    organization_id: str,
    invoice_id: str,
    invoice_number: str,
    entry_type: str,
    amount: float,
    currency: str,
    balance_after: float,
    recorded_by: str,
    reference: str | None = None,
) -> LedgerEntry:
    global _SessionLocal
    if _SessionLocal is None:
        init_sql_ledger()
    with _SessionLocal() as session:
        entry = LedgerEntry(
            organization_id=organization_id,
            invoice_id=invoice_id,
            invoice_number=invoice_number,
            entry_type=entry_type,
            amount=round(float(amount), 2),
            currency=currency or "USD",
            balance_after=round(float(balance_after), 2),
            reference=reference,
            recorded_by=recorded_by,
        )
        session.add(entry)
        session.commit()
        session.refresh(entry)
        return entry
