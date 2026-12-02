from datetime import date
from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    JSON,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column
from app.core.db import Base, Record


class Profile(Record, Base):
    __tablename__ = "profiles"
    role: Mapped[str] = mapped_column(String(12), default="student")
    age_range: Mapped[str] = mapped_column(String(12), default="unspecified")
    language: Mapped[str] = mapped_column(String(12), default="English")
    knowledge_level: Mapped[str] = mapped_column(String(16), default="beginner")
    consent: Mapped[bool] = mapped_column(default=False)
    external_ai: Mapped[bool] = mapped_column(default=False)
    onboarded: Mapped[bool] = mapped_column(default=False)


class Owned(Record):
    user_id: Mapped[str] = mapped_column(
        ForeignKey("profiles.id", ondelete="CASCADE"), index=True
    )


class Preference(Owned, Base):
    __tablename__ = "user_preferences"
    __table_args__ = (UniqueConstraint("user_id"),)
    expense_categories: Mapped[list] = mapped_column(JSON, default=list)
    savings_interest: Mapped[str] = mapped_column(String(100), default="")


class ConsentRecord(Owned, Base):
    __tablename__ = "consent_records"
    scope: Mapped[str] = mapped_column(String(32))
    granted: Mapped[bool]
    version: Mapped[str] = mapped_column(String(12), default="1")


class Transaction(Owned, Base):
    __tablename__ = "transactions"
    __table_args__ = (
        CheckConstraint("amount_minor > 0"),
        CheckConstraint("kind IN ('income','expense')"),
        Index("ix_ledger_owner_day", "user_id", "occurred_on"),
    )
    amount_minor: Mapped[int] = mapped_column(BigInteger)
    kind: Mapped[str] = mapped_column(String(7))
    category: Mapped[str] = mapped_column(String(40))
    description: Mapped[str] = mapped_column(String(240), default="")
    occurred_on: Mapped[date] = mapped_column(Date)
    recurring: Mapped[str] = mapped_column(String(8), default="none")
    series_key: Mapped[str | None] = mapped_column(String(80), unique=True)


class Category(Owned, Base):
    __tablename__ = "categories"
    __table_args__ = (UniqueConstraint("user_id", "name"),)
    name: Mapped[str] = mapped_column(String(40))


class Allowance(Owned, Base):
    __tablename__ = "allowances"
    __table_args__ = (UniqueConstraint("user_id"), CheckConstraint("amount_minor >= 0"))
    amount_minor: Mapped[int] = mapped_column(BigInteger)
    frequency: Mapped[str] = mapped_column(String(8))
    next_date: Mapped[date]


class Budget(Owned, Base):
    __tablename__ = "budgets"
    __table_args__ = (
        UniqueConstraint("user_id", "category"),
        CheckConstraint("amount_minor >= 0"),
    )
    category: Mapped[str] = mapped_column(String(40))
    amount_minor: Mapped[int] = mapped_column(BigInteger)


class SavingsGoal(Owned, Base):
    __tablename__ = "savings_goals"
    name: Mapped[str] = mapped_column(String(100))
    target_minor: Mapped[int] = mapped_column(BigInteger)
    target_date: Mapped[date]
    priority: Mapped[str] = mapped_column(String(8))
    icon: Mapped[str] = mapped_column(String(32), default="")
    __table_args__ = (CheckConstraint("target_minor > 0"),)


class SavingsAllocation(Owned, Base):
    __tablename__ = "savings_allocations"
    goal_id: Mapped[str] = mapped_column(
        ForeignKey("savings_goals.id", ondelete="CASCADE"), index=True
    )
    amount_minor: Mapped[int] = mapped_column(BigInteger)
    __table_args__ = (CheckConstraint("amount_minor > 0"),)


class AuditEvent(Owned, Base):
    __tablename__ = "audit_events"
    action: Mapped[str] = mapped_column(String(32))


class DeletedIdentity(Base):
    __tablename__ = "deleted_identities"
    digest: Mapped[str] = mapped_column(String(64), primary_key=True)
