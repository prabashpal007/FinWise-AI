from datetime import date, datetime, time, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.models.core import Budget, Preference, Profile, SavingsAllocation
from app.models.education import (
    Achievement,
    Attempt,
    Award,
    Expense,
    Group,
    Lesson,
    Member,
    Module,
    Progress,
    Quiz,
    Split,
)
from app.security.auth import current_user
from app.services.classroom import allocate, laboratory, settlements
from app.services.curriculum import install_curriculum, stable

router = APIRouter(tags=["Classroom and collaboration"])
DB = Annotated[Session, Depends(get_db)]


def enrolled_user(user: Profile = Depends(current_user)):
    if not user.consent:
        raise HTTPException(403, "Complete onboarding to use the classroom.")
    return user


User = Annotated[Profile, Depends(enrolled_user)]
Name = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=64)
]
Money = Annotated[int, Field(strict=True, ge=0, le=1000000000)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Answer(Input):
    choice: int = Field(ge=0, le=9)


class Lab(Input):
    mode: Literal[
        "simple", "compound", "inflation", "diversification", "emergency", "budget"
    ]
    principal_minor: Money
    rate_percent: int = Field(ge=0, le=30)
    years: int = Field(ge=1, le=30)
    monthly_minor: Money = 0


def curriculum(db):
    try:
        install_curriculum(db)
    except IntegrityError:
        db.rollback()
        if not db.scalar(select(Lesson.id).limit(1)):
            raise


@router.get("/learning")
def learning(db: DB, user: User):
    curriculum(db)
    rows = db.execute(
        select(Lesson, Module.name, Quiz)
        .join(Module, Module.id == Lesson.module_id)
        .join(Quiz, Quiz.lesson_id == Lesson.id)
        .order_by(Lesson.created_at)
    ).all()
    done = set(
        db.scalars(select(Progress.lesson_id).where(Progress.user_id == user.id))
    )
    week = date.today() - timedelta(days=date.today().weekday())
    weekly = db.scalar(
        select(func.count())
        .select_from(Progress)
        .where(
            Progress.user_id == user.id,
            Progress.created_at >= datetime.combine(week, time.min),
        )
    )
    attempts = set(
        db.scalars(select(Attempt.quiz_id).where(Attempt.user_id == user.id))
    )
    xp = 20 * len(done) + 5 * len(attempts)
    lessons = [
        dict(
            id=lesson.id,
            title=lesson.title,
            path=p,
            explanation=lesson.explanation,
            example=lesson.example,
            activity=lesson.activity,
            question=q.question,
            options=q.options,
            completed=lesson.id in done,
        )
        for lesson, p, q in rows
    ]
    missed = set(
        db.scalars(
            select(Quiz.lesson_id)
            .join(Attempt, Attempt.quiz_id == Quiz.id)
            .where(Attempt.user_id == user.id, Attempt.correct.is_(False))
        )
    )
    interest = db.scalar(
        select(Preference.savings_interest).where(Preference.user_id == user.id)
    )
    next_lessons = [lesson for lesson in lessons if not lesson["completed"]]

    def rank(lesson):
        if lesson["id"] in missed:
            return 0, "Review a question you practised."
        if interest and lesson["title"] == "Save for a goal":
            return 1, "Practise planning for your savings goal."
        if lesson["path"].lower() == user.knowledge_level:
            return 2, "Matches your selected learning level."
        return 3, "Continue your learning path."

    next_lessons.sort(key=lambda lesson: rank(lesson)[0])
    recommendations = [
        dict(id=lesson["id"], title=lesson["title"], reason=rank(lesson)[1])
        for lesson in next_lessons[:3]
    ]
    milestones = []
    if db.scalar(select(Budget.id).where(Budget.user_id == user.id).limit(1)):
        milestones.append("Budget planner")
    if db.scalar(
        select(SavingsAllocation.id)
        .where(SavingsAllocation.user_id == user.id)
        .limit(1)
    ):
        milestones.append("Goal builder")
    xp += 10 * len(milestones)
    return dict(
        lessons=lessons,
        recommendations=recommendations,
        xp=xp,
        level=1 + xp // 100,
        badges=milestones
        + list(
            db.scalars(
                select(Achievement.name)
                .join(Award, Award.achievement_id == Achievement.id)
                .where(Award.user_id == user.id)
            )
        ),
        challenge={
            "title": "Complete two lessons this week",
            "progress": min(weekly, 2),
            "target": 2,
        },
        certificate="FinWise AI platform completion record · Financial literacy"
        if len(done) == len(rows)
        else None,
    )


@router.post("/quizzes/{lesson_id}")
def grade(lesson_id: str, body: Answer, db: DB, user: User):
    curriculum(db)
    quiz = db.scalar(select(Quiz).where(Quiz.lesson_id == lesson_id))
    if not quiz or body.choice >= len(quiz.options):
        raise HTTPException(422, "Choose an option from this lesson.")
    correct = body.choice == quiz.answer
    db.add(
        Attempt(user_id=user.id, quiz_id=quiz.id, choice=body.choice, correct=correct)
    )
    db.flush()
    if correct:
        badge = stable("badge", "First lesson")
        for model, fields in (
            (Progress, {"lesson_id": lesson_id}),
            (Award, {"achievement_id": badge}),
        ):
            if not db.scalar(select(model.id).filter_by(user_id=user.id, **fields)):
                try:
                    with db.begin_nested():
                        db.add(model(user_id=user.id, **fields))
                        db.flush()
                except IntegrityError:
                    pass
    db.commit()
    return {
        "correct": correct,
        "feedback": quiz.feedback,
        "xp": learning(db, user)["xp"],
    }


@router.post("/simulations/lab")
def lab(body: Lab, user: User):
    return laboratory(
        body.mode,
        body.principal_minor,
        body.rate_percent,
        body.years,
        body.monthly_minor,
    )


class GroupCreate(Input):
    name: Name
    members: list[Name] = Field(min_length=2, max_length=40)

    @model_validator(mode="after")
    def distinct_names(self):
        if len({n.casefold() for n in self.members}) != len(self.members):
            raise ValueError("Choose distinct member labels.")
        return self


class NewMember(Input):
    name: Name


class NewExpense(Input):
    description: Name
    amount_minor: int = Field(strict=True, gt=0, le=1000000000)
    payer_id: str
    method: Literal["equal", "percentage", "custom"] = "equal"
    shares: dict[str, Money] = Field(default_factory=dict, max_length=40)


def owned_group(db, user, group_id):
    group = db.scalar(
        select(Group).where(Group.id == group_id, Group.user_id == user.id)
    )
    if not group:
        raise HTTPException(404, "Group unavailable.")
    return group


@router.get("/groups")
def groups(db: DB, user: User):
    return [
        {"id": g.id, "name": g.name}
        for g in db.scalars(select(Group).where(Group.user_id == user.id))
    ]


@router.post("/groups", status_code=201)
def create_group(body: GroupCreate, db: DB, user: User):
    group = Group(user_id=user.id, name=body.name)
    db.add(group)
    db.flush()
    db.add_all(Member(group_id=group.id, name=n) for n in body.members)
    db.commit()
    return group_detail(group.id, db, user)


@router.post("/groups/{group_id}/members", status_code=201)
def add_member(group_id: str, body: NewMember, db: DB, user: User):
    owned_group(db, user, group_id)
    members = list(db.scalars(select(Member.name).where(Member.group_id == group_id)))
    if len(members) >= 40 or body.name.casefold() in {n.casefold() for n in members}:
        raise HTTPException(422, "Use a distinct name in a group of up to forty.")
    db.add(Member(name=body.name, group_id=group_id))
    db.commit()
    return group_detail(group_id, db, user)


@router.get("/groups/{group_id}")
def group_detail(group_id: str, db: DB, user: User):
    group = owned_group(db, user, group_id)
    members = [
        {"id": m.id, "name": m.name}
        for m in db.scalars(select(Member).where(Member.group_id == group_id))
    ]
    balances = {m["id"]: 0 for m in members}
    expenses = []
    for e in db.scalars(
        select(Expense)
        .where(Expense.group_id == group_id)
        .order_by(Expense.created_at.desc())
    ):
        balances[e.payer_id] += e.amount_minor
        expenses.append(
            dict(
                id=e.id,
                description=e.description,
                amount_minor=e.amount_minor,
                payer_id=e.payer_id,
                method=e.method,
                created_at=e.created_at,
            )
        )
    for m, amount in db.execute(
        select(Split.member_id, func.sum(Split.amount_minor))
        .join(Expense, Expense.id == Split.expense_id)
        .where(Expense.group_id == group_id)
        .group_by(Split.member_id)
    ):
        balances[m] -= amount
    return dict(
        id=group.id,
        name=group.name,
        members=members,
        expenses=expenses,
        balances=balances,
        settlements=settlements(balances),
    )


@router.post("/groups/{group_id}/expenses", status_code=201)
def group_expense(group_id: str, body: NewExpense, db: DB, user: User):
    owned_group(db, user, group_id)
    members = list(db.scalars(select(Member.id).where(Member.group_id == group_id)))
    if body.payer_id not in members:
        raise HTTPException(422, "Select a payer from this group.")
    try:
        parts = allocate(body.amount_minor, members, body.method, body.shares)
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc
    expense = Expense(group_id=group_id, **body.model_dump(exclude={"shares"}))
    db.add(expense)
    db.flush()
    db.add_all(
        Split(expense_id=expense.id, member_id=m, amount_minor=a)
        for m, a in parts.items()
    )
    db.commit()
    return group_detail(group_id, db, user)
