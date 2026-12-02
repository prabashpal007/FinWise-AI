from sqlalchemy import ForeignKey, JSON, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, Record
from app.models.core import Owned


class FinancialInsight(Owned, Base):
    __tablename__ = "financial_insights"
    __table_args__ = (UniqueConstraint("user_id", "transaction_id"),)
    transaction_id: Mapped[str] = mapped_column(
        ForeignKey("transactions.id", ondelete="CASCADE")
    )
    dismissed: Mapped[bool] = mapped_column(default=True)


class ForecastRun(Owned, Base):
    __tablename__ = "forecast_runs"
    report: Mapped[dict] = mapped_column(JSON)


class ChatSession(Owned, Base):
    __tablename__ = "chat_sessions"


class ChatMessage(Owned, Base):
    __tablename__ = "chat_messages"
    session_id: Mapped[str] = mapped_column(
        ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(12))
    content: Mapped[str] = mapped_column(String(3200))


class ModelVersion(Record, Base):
    __tablename__ = "model_versions"
    version: Mapped[str] = mapped_column(String(80), unique=True)
    provenance: Mapped[str] = mapped_column(String(120))
