"""Database sessions. Production schema changes run through Alembic."""

import os
from pathlib import Path
from uuid import uuid4
from datetime import datetime, timezone
from dotenv import load_dotenv
from sqlalchemy import DateTime, String, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

ROOT = Path(__file__).resolve().parents[3]
load_dotenv(ROOT / ".env")
MODE = os.getenv("APP_MODE", "demo")
if MODE not in {"production", "demo"}:
    raise RuntimeError("APP_MODE must be demo or production")
URL = (
    os.getenv("DATABASE_URL")
    if MODE == "production"
    else os.getenv(
        "DEMO_DATABASE_URL", "sqlite:///" + str(ROOT / "finwise-demo.sqlite3")
    )
)
if (
    not URL
    or (MODE == "production" and not URL.startswith("postgresql"))
    or (MODE == "demo" and not URL.startswith("sqlite"))
):
    raise RuntimeError(
        "Select a dedicated SQLite demo database or production PostgreSQL database"
    )
engine = create_engine(
    URL,
    pool_pre_ping=True,
    hide_parameters=True,
    connect_args={"check_same_thread": False} if MODE == "demo" else {},
)
if engine.dialect.name == "sqlite":

    @event.listens_for(engine, "connect")
    def sqlite_constraints(conn, _):
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=10000")


class Base(DeclarativeBase):
    pass


class Record:
    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_db():
    with SessionLocal() as db:
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise


def load_models():
    from importlib import import_module

    for name in ("core", "education", "intelligence"):
        import_module("app.models." + name)
