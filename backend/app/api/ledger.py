import csv
import io
from datetime import date
from typing import Annotated, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import ValidationError
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session
from app.core.db import MODE, get_db
from app.models.core import (
    Allowance,
    Budget,
    Category,
    ConsentRecord,
    Preference,
    Profile,
    SavingsAllocation,
    SavingsGoal,
    Transaction,
)
from app.schemas.core import (
    Allocation,
    BudgetInput,
    CategoryInput,
    Entry,
    Goal,
    ImportCSV,
    ProfileInput,
    Purchase,
    Schedule,
)
from app.security.auth import current_user, demo_token
from app.services.finance import (
    CATEGORIES,
    account,
    goal_metrics,
    lock_owner,
    next_occurrence,
    owned,
    plan,
    row_data,
    summary,
)

router = APIRouter()
DB = Annotated[Session, Depends(get_db)]
Identity = Annotated[Profile, Depends(current_user)]


def student(identity: Identity):
    if identity.role != "student" or not identity.consent:
        raise HTTPException(403, "A consenting student profile is required")
    return identity


User = Annotated[Profile, Depends(student)]
FIELDS = ("kind", "amount_minor", "category", "description", "occurred_on", "recurring")


def owned_item(db, model, uid, identifier):
    obj = db.scalar(owned(db, model, uid).where(model.id == identifier))
    if obj is None:
        raise HTTPException(404, "Record not found")
    return obj


def ensure_reserves(db, uid):
    db.flush()
    funds = account(db, uid)
    if funds["allocated_minor"] and funds["available_minor"] < 0:
        raise HTTPException(
            409, "Release savings before using money reserved for a goal"
        )


@router.post("/auth/demo", status_code=201)
def demo(db: DB, role: Literal["student", "guardian"] = "student"):
    if MODE != "demo":
        raise HTTPException(404, "Unavailable")
    profile = Profile(role=role, consent=True)
    db.add(profile)
    db.flush()
    return {
        "access_token": demo_token(profile.id),
        "token_type": "bearer",
        "mode": "demo",
        "expires_in": 43200,
    }


def profile_data(db, user):
    pref = db.scalar(owned(db, Preference, user.id))
    return dict(
        **row_data(
            user,
            "id",
            "role",
            "language",
            "age_range",
            "knowledge_level",
            "consent",
            "external_ai",
            "onboarded",
        ),
        expense_categories=pref.expense_categories if pref else [],
        savings_interest=pref.savings_interest if pref else "",
    )


@router.get("/profile")
def profile(db: DB, user: Identity):
    return profile_data(db, user)


@router.put("/profile")
def preferences(data: ProfileInput, db: DB, user: Identity):
    lock_owner(db, user.id)
    if user.role != data.role and (
        user.onboarded or (data.role == "guardian" and data.age_range != "adult")
    ):
        raise HTTPException(409, "Role is fixed after onboarding")
    if data.role == "student" and data.age_range == "adult":
        raise HTTPException(422, "Choose a student age range")
    if data.external_ai and not data.consent:
        raise HTTPException(422, "Sharing requires consent")
    for scope in ("consent", "external_ai"):
        value = getattr(data, scope)
        if getattr(user, scope) != value:
            db.add(ConsentRecord(user_id=user.id, scope=scope, granted=value))
    for key in (
        "role",
        "age_range",
        "language",
        "knowledge_level",
        "consent",
        "external_ai",
    ):
        setattr(user, key, getattr(data, key))
    pref = db.scalar(owned(db, Preference, user.id))
    if not pref:
        pref = Preference(user_id=user.id)
        db.add(pref)
    user.onboarded = True
    pref.expense_categories = data.expense_categories
    pref.savings_interest = data.savings_interest
    db.flush()
    return profile_data(db, user)


@router.get("/categories")
def categories(db: DB, user: User):
    return CATEGORIES + [
        c.name for c in db.scalars(owned(db, Category, user.id).order_by(Category.name))
    ]


@router.post("/categories", status_code=201)
def add_category(data: CategoryInput, db: DB, user: User):
    lock_owner(db, user.id)
    if data.name.casefold() in {c.casefold() for c in categories(db, user)}:
        raise HTTPException(409, "Category exists")
    db.add(Category(user_id=user.id, name=data.name))
    return {"name": data.name}


@router.delete("/categories/{name}", status_code=204)
def remove_category(name: str, db: DB, user: User):
    lock_owner(db, user.id)
    custom = db.scalar(owned(db, Category, user.id).where(Category.name == name))
    if not custom:
        raise HTTPException(404, "Custom category not found")
    db.delete(custom)
    return Response(status_code=204)


def duplicate(db, uid, entry):
    return db.scalar(
        select(Transaction.id)
        .where(
            Transaction.user_id == uid,
            *[
                getattr(Transaction, k) == getattr(entry, k)
                for k in FIELDS
                if k != "recurring"
            ],
        )
        .limit(1)
    )


@router.post("/transactions", status_code=201)
def create_entry(data: Entry, db: DB, user: User, confirm_duplicate: bool = False):
    lock_owner(db, user.id)
    if not confirm_duplicate and duplicate(db, user.id, data):
        raise HTTPException(
            409, "This entry matches an existing record. Confirm to record it again."
        )
    record = Transaction(user_id=user.id, **data.model_dump())
    db.add(record)
    ensure_reserves(db, user.id)
    return row_data(record, "id", *FIELDS)


@router.get("/transactions")
def entries(
    db: DB,
    user: User,
    q: str = Query("", max_length=120),
    category: str | None = None,
    kind: Literal["income", "expense"] | None = None,
    start: date | None = None,
    end: date | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
):
    stmt = owned(db, Transaction, user.id)
    if q:
        stmt = stmt.where(
            Transaction.description.icontains(q, autoescape=True)
            | Transaction.category.icontains(q, autoescape=True)
        )
    if category:
        stmt = stmt.where(Transaction.category == category)
    if kind:
        stmt = stmt.where(Transaction.kind == kind)
    if start:
        stmt = stmt.where(Transaction.occurred_on >= start)
    if end:
        stmt = stmt.where(Transaction.occurred_on <= end)
    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    rows = db.scalars(
        stmt.order_by(
            Transaction.occurred_on.desc(),
            Transaction.created_at.desc(),
            Transaction.id,
        )
        .offset(offset)
        .limit(limit)
    )
    return {"items": [row_data(r, "id", *FIELDS) for r in rows], "total": total}


@router.get("/transactions/export")
def export_csv(db: DB, user: User):
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=FIELDS)
    writer.writeheader()
    for row in db.scalars(
        owned(db, Transaction, user.id).order_by(Transaction.occurred_on)
    ):
        values = row_data(row, *FIELDS)
        for key in ("description", "category"):
            if values[key].lstrip().startswith(("=", "+", "-", "@")):
                values[key] = "'" + values[key]
        writer.writerow(values)
    return Response(
        output.getvalue(),
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="finwise-transactions.csv"'
        },
    )


@router.post("/transactions/import")
def import_csv(data: ImportCSV, db: DB, user: User):
    lock_owner(db, user.id)
    reader = csv.DictReader(io.StringIO(data.csv.lstrip("\ufeff")))
    if not reader.fieldnames or set(reader.fieldnames) != set(FIELDS):
        raise HTTPException(422, "Use the CSV export headers")
    records = []
    skipped = 0
    seen = set()
    try:
        for index, raw in enumerate(reader, 2):
            if index > 1001:
                raise HTTPException(422, "Import at most 1000 rows")
            raw["amount_minor"] = int(raw["amount_minor"])
            item = Entry.model_validate(raw)
            key = (
                item.kind,
                item.amount_minor,
                item.category,
                item.description,
                item.occurred_on,
            )
            if key in seen or duplicate(db, user.id, item):
                skipped += 1
                continue
            seen.add(key)
            records.append(item.model_dump())
    except (ValueError, ValidationError, TypeError, csv.Error):
        raise HTTPException(
            422, f"Invalid CSV values on row {reader.line_num}"
        ) from None
    if data.confirm:
        db.add_all(Transaction(user_id=user.id, **values) for values in records)
        ensure_reserves(db, user.id)
    return {
        "items": records,
        "duplicates": skipped,
        "saved": len(records) if data.confirm else 0,
    }


@router.post("/transactions/recurring")
def apply_recurring(db: DB, user: User):
    lock_owner(db, user.id)
    roots = db.scalars(
        owned(db, Transaction, user.id).where(Transaction.recurring != "none")
    )
    created = 0
    for root in roots:
        # Bound each request, resume where the materialized schedule left off.
        latest = db.scalar(
            select(func.max(Transaction.occurred_on)).where(
                Transaction.user_id == user.id,
                Transaction.series_key.startswith(root.id + ":"),
            )
        )
        base = root.occurred_on
        if not latest:
            n = 1
        elif root.recurring == "weekly":
            n = (latest - base).days // 7 + 1
        else:
            n = (latest.year - base.year) * 12 + latest.month - base.month + 1
        while created < 200:
            due = next_occurrence(base, root.recurring, n)
            if due > date.today():
                break
            db.add(
                Transaction(
                    user_id=user.id,
                    **row_data(root, "kind", "amount_minor", "category", "description"),
                    recurring="none",
                    occurred_on=due,
                    series_key=f"{root.id}:{due}",
                )
            )
            n += 1
            created += 1
    ensure_reserves(db, user.id)
    return {"created": created}


@router.patch("/transactions/{identifier}")
def edit_entry(identifier: str, data: Entry, db: DB, user: User):
    lock_owner(db, user.id)
    row = owned_item(db, Transaction, user.id, identifier)
    for k, v in data.model_dump().items():
        setattr(row, k, v)
    ensure_reserves(db, user.id)
    return row_data(row, "id", *FIELDS)


@router.delete("/transactions/{identifier}", status_code=204)
def delete_entry(identifier: str, db: DB, user: User):
    lock_owner(db, user.id)
    db.delete(owned_item(db, Transaction, user.id, identifier))
    ensure_reserves(db, user.id)
    return Response(status_code=204)


@router.get("/dashboard")
def dashboard(db: DB, user: User, start: date | None = None, end: date | None = None):
    return summary(db, user.id, start, end)


@router.get("/allowances")
def allowance(db: DB, user: User):
    row = db.scalar(owned(db, Allowance, user.id))
    return row_data(row, "amount_minor", "frequency", "next_date") if row else None


@router.put("/allowances")
def set_allowance(data: Schedule, db: DB, user: User):
    lock_owner(db, user.id)
    row = db.scalar(owned(db, Allowance, user.id))
    if row is None:
        db.add(Allowance(user_id=user.id, **data.model_dump()))
    else:
        for k, v in data.model_dump().items():
            setattr(row, k, v)
    return data


@router.get("/budgets")
def budgets(db: DB, user: User):
    return plan(db, user.id)


@router.put("/budgets")
def save_budget(data: BudgetInput, db: DB, user: User):
    lock_owner(db, user.id)
    proposal = plan(db, user.id)
    if sum(data.limits.values()) > max(
        0, account(db, user.id)["available_minor"] - proposal["savings_minor"]
    ):
        raise HTTPException(422, "Limits exceed spendable funds")
    db.execute(delete(Budget).where(Budget.user_id == user.id))
    db.add_all(
        Budget(user_id=user.id, category=k, amount_minor=v)
        for k, v in data.limits.items()
    )
    db.flush()
    return plan(db, user.id)


@router.get("/savings")
def goals(db: DB, user: User):
    return goal_metrics(db, user.id)


@router.post("/savings", status_code=201)
def create_goal(data: Goal, db: DB, user: User):
    if data.target_date < date.today():
        raise HTTPException(422, "Choose today or a future date")
    row = SavingsGoal(user_id=user.id, **data.model_dump())
    db.add(row)
    db.flush()
    return next(g for g in goal_metrics(db, user.id) if g["id"] == row.id)


@router.post("/savings/{identifier}/allocate")
def allocate(identifier: str, data: Allocation, db: DB, user: User):
    lock_owner(db, user.id)
    goal = owned_item(db, SavingsGoal, user.id, identifier)
    current = (
        db.scalar(
            select(func.sum(SavingsAllocation.amount_minor)).where(
                SavingsAllocation.user_id == user.id,
                SavingsAllocation.goal_id == goal.id,
            )
        )
        or 0
    )
    if data.amount_minor > min(
        account(db, user.id)["available_minor"], goal.target_minor - current
    ):
        raise HTTPException(
            409, "Allocation exceeds available money or the remaining goal"
        )
    db.add(
        SavingsAllocation(
            user_id=user.id, goal_id=goal.id, amount_minor=data.amount_minor
        )
    )
    db.flush()
    return next(g for g in goal_metrics(db, user.id) if g["id"] == goal.id)


@router.delete("/savings/{identifier}", status_code=204)
def release_goal(identifier: str, db: DB, user: User):
    lock_owner(db, user.id)
    db.delete(owned_item(db, SavingsGoal, user.id, identifier))
    return Response(status_code=204)


@router.post("/purchase")
def purchase(data: Purchase, db: DB, user: User):
    funds = account(db, user.id)
    budget = plan(db, user.id)
    after = funds["available_minor"] - data.price_minor
    impact = min(
        budget["savings_minor"],
        max(0, budget["savings_minor"] + budget["essential_minor"] - after),
    )
    affordable = after >= budget["essential_minor"] + budget["savings_minor"]
    advice = (
        "The purchase fits your current plan."
        if affordable
        else "Try setting aside a little each allowance until the price fits after essentials and goals."
    )
    if data.need == "want":
        advice += " You could wait a day and decide again."
    return {
        "name": data.name,
        "affordable": affordable,
        "remaining_minor": after,
        "goal_impact_minor": impact,
        "essential_minor": budget["essential_minor"],
        "advice": advice,
        "days_to_allowance": budget["days"],
    }
