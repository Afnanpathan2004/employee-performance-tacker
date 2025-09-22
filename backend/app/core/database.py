"""
SQLAlchemy engine, session and FastAPI dependency.

Behavior:
- Attempts to use settings.database_url (e.g. Postgres).
- If the attempt to connect fails, falls back to a local SQLite file `./perfdb_dev.sqlite3`.
- Exposes `engine`, `SessionLocal`, `Base`, and the FastAPI dependency `get_db`.
"""

from typing import Generator, Optional
import logging

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings

logger = logging.getLogger(__name__)
logger.addHandler(logging.NullHandler())


def _create_engine(url: str):
    """Create SQLAlchemy engine; add sqlite connect_args if needed."""
    connect_args = {}
    if url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
    return create_engine(url, pool_pre_ping=True, future=True, connect_args=connect_args)


def _init_engine() -> object:
    """
    Initialize engine:
      - Try primary DB URL from settings.database_url.
      - If it fails, fall back to sqlite:///./perfdb_dev.sqlite3.
    """
    db_url: Optional[str] = (settings.database_url or "").strip()
    if not db_url:
        logger.warning("No DATABASE_URL configured — using SQLite fallback for development.")
        fallback = "sqlite:///./perfdb_dev.sqlite3"
        engine = _create_engine(fallback)
        logger.info("Using fallback SQLite DB for development", extra={"db_url": fallback})
        return engine

    try:
        engine = _create_engine(db_url)
        # Quick smoke-test for non-sqlite backends
        if not db_url.startswith("sqlite"):
            with engine.connect() as conn:
                conn.execute("SELECT 1")
        logger.info("Connected to primary database", extra={"db_url": db_url})
        return engine

    except Exception:
        logger.exception("Failed to connect to primary database; falling back to SQLite. "
                         "Ensure DATABASE_URL and credentials are correct.")
        fallback = "sqlite:///./perfdb_dev.sqlite3"
        engine = _create_engine(fallback)
        logger.info("Using fallback SQLite DB for development", extra={"db_url": fallback})
        return engine


# Engine / Session / Base used by the application
engine = _init_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()


# FastAPI dependency
def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency that yields a SQLAlchemy Session and ensures it is closed.
    Usage in endpoints:
        def endpoint(db: Session = Depends(get_db)):
            ...
    """
    db: Session = SessionLocal()
    try:
        yield db
    except SQLAlchemyError:
        # Optional: handle / log DB-level exceptions here if you want
        db.rollback()
        raise
    finally:
        db.close()
