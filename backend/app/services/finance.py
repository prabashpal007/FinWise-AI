"""All accounting is integer paise. Recommendations and simulations are estimates."""

from calendar import monthrange
from collections import defaultdict
from datetime import date, timedelta
from sqlalchemy import func, select, update
from fastapi import HTTPException
from app.models.core import (
    Allowance,
    Budget,
    Profile,
    SavingsAllocation,
    SavingsGoal,
    Transaction,
)

CATEGORIES = [
    "Food",
    "Transport",
    "Education",
    "Stationery",
    "Entertainment",
    "Games",
    "Shopping",
    "Gifts",
    "Miscellaneous",
]
ESSENTIAL = {"food", "transport", "education", "stationery"}


def lock_owner(db, uid):
    # A write lock also serializes account mutations on SQLite.
    db.execute(update(Profile).where(Profile.id == uid).values(role=Profile.role))


def owned(db, model, uid):
    return select(model).where(model.user_id == uid)


def row_data(obj, *fields):
    return {field: getattr(obj, field) for field in fields}


def ceil_div(number, divisor):
    return (number + divisor - 1) // divisor


def next_occurrence(origin, frequency, n=1):
    if frequency == "weekly":
        return origin + timedelta(days=7 * n)
    month_index = origin.year * 12 + origin.month - 1 + n
    year, month = divmod(month_index, 12)
    return date(year, month + 1, min(origin.day, monthrange(year, month + 1)[1]))


def upcoming(schedule, today):
    if schedule is None:
        return None
    first = schedule.next_date
    if first >= today:
        return first
    periods = (
        max(1, ceil_div((today - first).days, 7))
        if schedule.frequency == "weekly"
        else max(1, (today.year - first.year) * 12 + today.month - first.month)
    )
    candidate = next_occurrence(first, schedule.frequency, periods)
    return (
        candidate
        if candidate >= today
        else next_occurrence(first, schedule.frequency, periods + 1)
    )


def account(db, uid):
    sums = dict(
        db.execute(
            select(Transaction.kind, func.sum(Transaction.amount_minor))
            .where(Transaction.user_id == uid)
            .group_by(Transaction.kind)
        ).all()
    )
    allocated = int(
        db.scalar(
            select(func.sum(SavingsAllocation.amount_minor)).where(
                SavingsAllocation.user_id == uid
            )
        )
        or 0
    )
    income, expense = int(sums.get("income", 0)), int(sums.get("expense", 0))
    return {
        "income_minor": income,
        "expense_minor": expense,
        "allocated_minor": allocated,
        "balance_minor": income - expense,
        "available_minor": income - expense - allocated,
    }


def recent(db, uid, days=30):
    return db.execute(
        select(Transaction.category, func.sum(Transaction.amount_minor))
        .where(
            Transaction.user_id == uid,
            Transaction.kind == "expense",
            Transaction.occurred_on.between(
                date.today() - timedelta(days=days - 1), date.today()
            ),
        )
        .group_by(Transaction.category)
    ).all()


def goal_metrics(db, uid):
    schedule = db.scalar(owned(db, Allowance, uid))
    today = date.today()
    allocations = dict(
        db.execute(
            select(SavingsAllocation.goal_id, func.sum(SavingsAllocation.amount_minor))
            .where(SavingsAllocation.user_id == uid)
            .group_by(SavingsAllocation.goal_id)
        ).all()
    )
    goals = db.scalars(owned(db, SavingsGoal, uid)).all()
    weekly_capacity = (
        (
            schedule.amount_minor
            if schedule.frequency == "weekly"
            else schedule.amount_minor * 7 // 30
        )
        if schedule
        else 0
    )
    weekly_capacity = max(
        0,
        weekly_capacity
        - ceil_div(
            sum(v for k, v in recent(db, uid) if k.casefold() in ESSENTIAL) * 7, 30
        ),
    )
    remaining_capacity = weekly_capacity
    data = []
    for goal in sorted(
        goals,
        key=lambda g: (
            {"high": 0, "medium": 1, "low": 2}[g.priority],
            g.target_date,
            g.id,
        ),
    ):
        allocated = int(allocations.get(goal.id, 0))
        remaining = max(0, goal.target_minor - allocated)
        days = max(1, (goal.target_date - today).days)
        weekly = ceil_div(remaining * 7, days)
        capacity = min(remaining_capacity, weekly)
        remaining_capacity -= capacity
        days_needed = ceil_div(remaining * 7, capacity) if capacity else 0
        eta = (
            today
            if not remaining
            else (
                today + timedelta(days=days_needed)
                if capacity and days_needed <= (date.max - today).days
                else None
            )
        )
        feasible = not remaining or bool(eta and eta <= goal.target_date)
        data.append(
            dict(
                **row_data(
                    goal,
                    "id",
                    "name",
                    "target_minor",
                    "target_date",
                    "priority",
                    "icon",
                ),
                allocated_minor=allocated,
                weekly_minor=weekly,
                monthly_minor=ceil_div(remaining * 30, days),
                progress_percent=allocated * 100 // goal.target_minor,
                estimated_completion=eta,
                feasible=feasible,
                alternative=None
                if feasible
                else "Try a later target date or a smaller goal.",
            )
        )
    return data


def plan(db, uid):
    money = account(db, uid)
    free = max(0, money["available_minor"])
    schedule = db.scalar(owned(db, Allowance, uid))
    next_date = upcoming(schedule, date.today())
    days = max(1, (next_date - date.today()).days) if next_date else 30
    spending = {k: int(v) for k, v in recent(db, uid)}
    essential = min(
        free,
        ceil_div(
            sum(v for k, v in spending.items() if k.casefold() in ESSENTIAL) * days, 30
        ),
    )
    goals = goal_metrics(db, uid)
    needed = sum(ceil_div(g["weekly_minor"] * days, 7) for g in goals)
    saving = min(free - essential, needed)
    spend = free - saving
    saved = dict(
        db.execute(
            select(Budget.category, Budget.amount_minor).where(Budget.user_id == uid)
        ).all()
    )
    weights = saved or spending or dict.fromkeys(CATEGORIES, 1)
    total = sum(weights.values())
    cap = min(spend, total) if saved else spend
    limits = {k: (cap * v // total if total else 0) for k, v in weights.items()}
    if total:
        for k in sorted(limits, key=lambda k: -(cap * weights[k] % total))[
            : cap - sum(limits.values())
        ]:
            limits[k] += 1
    warnings = []
    if needed > saving:
        warnings.append("Savings targets exceed the money available after essentials.")
    if saved and sum(saved.values()) > spend:
        warnings.append("Category limits were reduced to fit today's funds.")
    if free == 0:
        warnings.append("There is no unallocated money to spend.")
    if not schedule:
        warnings.append(
            "Using a 30-day planning window until you set an allowance schedule."
        )
    return {
        "daily_minor": spend // days,
        "weekly_minor": min(spend, spend * 7 // days),
        "monthly_minor": min(spend, spend * 30 // days),
        "savings_minor": saving,
        "essential_minor": essential,
        "limits": limits,
        "warnings": warnings,
        "days": days,
    }


def summary(db, uid, start=None, end=None):
    today = date.today()
    end = end or today
    start = start or end - timedelta(days=29)
    if end < start or (end - start).days > 366:
        raise HTTPException(422, "Choose an ordered range of up to one year")
    money = account(db, uid)
    daily = defaultdict(lambda: {"income_minor": 0, "expense_minor": 0})
    categories = defaultdict(int)
    stmt = (
        select(
            Transaction.occurred_on,
            Transaction.kind,
            Transaction.category,
            func.sum(Transaction.amount_minor),
        )
        .where(Transaction.user_id == uid, Transaction.occurred_on.between(start, end))
        .group_by(Transaction.occurred_on, Transaction.kind, Transaction.category)
    )
    for day, kind, category, value in db.execute(stmt):
        daily[day][kind + "_minor"] += int(value)
        if kind == "expense":
            categories[category] += int(value)
    schedule = db.scalar(owned(db, Allowance, uid))
    limits = dict(
        db.execute(
            select(Budget.category, Budget.amount_minor).where(Budget.user_id == uid)
        ).all()
    )
    budget_usage = [
        {
            "category": k,
            "limit_minor": v,
            "spent_minor": categories[k],
            "percent": categories[k] * 100 // v if v else None,
        }
        for k, v in limits.items()
    ]
    progress = 0
    if "learning_progress" in Profile.metadata.tables:
        table = Profile.metadata.tables["learning_progress"]
        if "user_id" in table.c:
            progress = db.scalar(
                select(func.count()).select_from(table).where(table.c.user_id == uid)
            )
    days = [start + timedelta(days=n) for n in range((end - start).days + 1)]
    return dict(
        **money,
        week_minor=sum(v for _, v in recent(db, uid, 7)),
        month_minor=sum(v for _, v in recent(db, uid)),
        categories=[
            {"category": k, "amount_minor": v}
            for k, v in sorted(categories.items(), key=lambda x: -x[1])
        ],
        daily=[dict(date=d, **daily[d]) for d in days],
        goals=goal_metrics(db, uid),
        upcoming_allowance=upcoming(schedule, today),
        budget_utilization=budget_usage,
        learning_progress=progress,
        insight=(
            "Your largest expense category for this period is "
            + max(categories, key=categories.get)
            + "."
        )
        if any(categories.values())
        else "Record an expense to see your spending patterns.",
    )
