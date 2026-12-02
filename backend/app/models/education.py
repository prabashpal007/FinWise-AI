"""Learning, group ledgers and revocable guardian permissions."""

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Entity:
    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )


def ref(table):
    return mapped_column(ForeignKey(f"{table}.id", ondelete="CASCADE"), index=True)


class Module(Entity, Base):
    __tablename__ = "learning_modules"
    name: Mapped[str] = mapped_column(String(80), unique=True)


class Lesson(Entity, Base):
    __tablename__ = "lessons"
    module_id: Mapped[str] = ref("learning_modules")
    title: Mapped[str] = mapped_column(String(120))
    explanation: Mapped[str] = mapped_column(String(800))
    example: Mapped[str] = mapped_column(String(800))
    activity: Mapped[str] = mapped_column(String(500))


class Quiz(Entity, Base):
    __tablename__ = "quizzes"
    lesson_id: Mapped[str] = mapped_column(
        ForeignKey("lessons.id", ondelete="CASCADE"), unique=True
    )
    question: Mapped[str] = mapped_column(String(400))
    options: Mapped[list] = mapped_column(JSON)
    answer: Mapped[int] = mapped_column(Integer)
    feedback: Mapped[str] = mapped_column(String(500))


class Attempt(Entity, Base):
    __tablename__ = "quiz_attempts"
    user_id: Mapped[str] = ref("profiles")
    quiz_id: Mapped[str] = ref("quizzes")
    choice: Mapped[int]
    correct: Mapped[bool]


class Progress(Entity, Base):
    __tablename__ = "learning_progress"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id"),)
    user_id: Mapped[str] = ref("profiles")
    lesson_id: Mapped[str] = ref("lessons")


class Achievement(Entity, Base):
    __tablename__ = "achievements"
    name: Mapped[str] = mapped_column(String(80), unique=True)


class Award(Entity, Base):
    __tablename__ = "user_achievements"
    __table_args__ = (UniqueConstraint("user_id", "achievement_id"),)
    user_id: Mapped[str] = ref("profiles")
    achievement_id: Mapped[str] = ref("achievements")


class Challenge(Entity, Base):
    __tablename__ = "challenges"
    user_id: Mapped[str] = ref("profiles")
    title: Mapped[str] = mapped_column(String(160))


class Group(Entity, Base):
    __tablename__ = "expense_groups"
    user_id: Mapped[str] = ref("profiles")
    name: Mapped[str] = mapped_column(String(80))


class Member(Entity, Base):
    __tablename__ = "group_members"
    group_id: Mapped[str] = ref("expense_groups")
    name: Mapped[str] = mapped_column(String(64))


class Expense(Entity, Base):
    __tablename__ = "group_expenses"
    group_id: Mapped[str] = ref("expense_groups")
    payer_id: Mapped[str] = ref("group_members")
    amount_minor: Mapped[int]
    description: Mapped[str] = mapped_column(String(160))
    method: Mapped[str] = mapped_column(String(12))


class Split(Entity, Base):
    __tablename__ = "expense_splits"
    __table_args__ = (UniqueConstraint("expense_id", "member_id"),)
    expense_id: Mapped[str] = ref("group_expenses")
    member_id: Mapped[str] = ref("group_members")
    amount_minor: Mapped[int]


class Settlement(Entity, Base):
    __tablename__ = "settlements"
    group_id: Mapped[str] = ref("expense_groups")
    sender_id: Mapped[str] = ref("group_members")
    recipient_id: Mapped[str] = ref("group_members")
    amount_minor: Mapped[int]


class GuardianLink(Entity, Base):
    __tablename__ = "guardian_links"
    student_id: Mapped[str] = ref("profiles")
    guardian_id: Mapped[str | None] = ref("profiles")
    code_hash: Mapped[str | None] = mapped_column(String(64), unique=True)
    expires: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    summary: Mapped[bool] = mapped_column(Boolean, default=False)
    challenges: Mapped[bool] = mapped_column(Boolean, default=False)
    allowance: Mapped[bool] = mapped_column(Boolean, default=False)
