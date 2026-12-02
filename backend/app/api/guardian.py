"""Single-use links reveal only student-selected summary fields."""

from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe

from fastapi import APIRouter, HTTPException
from pydantic import Field
from sqlalchemy import or_, select, update

from app.api.education import DB, Input, User
from app.models.core import Allowance
from app.models.education import Challenge, GuardianLink
from app.schemas.core import Schedule
from app.services.finance import account, lock_owner, plan

router = APIRouter(tags=["Guardian permissions"])


class Permissions(Input):
    summary: bool = False
    challenges: bool = False
    allowance: bool = False


class Accept(Input):
    code: str = Field(min_length=20, max_length=100)


class ChallengeInput(Input):
    title: str = Field(min_length=1, max_length=160)


def require_role(user, role):
    if user.role != role or not user.consent:
        raise HTTPException(403, "Complete the appropriate profile and consent first.")


def public(link):
    return dict(
        id=link.id,
        linked=bool(link.guardian_id),
        summary=link.summary,
        challenges=link.challenges,
        allowance=link.allowance,
    )


def signed_link(db, user, link_id, permission):
    require_role(user, "guardian")
    stmt = (
        select(GuardianLink)
        .where(
            GuardianLink.id == link_id,
            GuardianLink.guardian_id == user.id,
            getattr(GuardianLink, permission).is_(True),
        )
        .with_for_update()
    )
    link = db.scalar(stmt)
    if not link:
        raise HTTPException(403, "This student has not shared that permission.")
    return link


@router.get("/guardian/links")
def links(db: DB, user: User):
    rows = db.scalars(
        select(GuardianLink).where(
            or_(GuardianLink.student_id == user.id, GuardianLink.guardian_id == user.id)
        )
    )
    return [public(link) for link in rows]


@router.post("/guardian/invites", status_code=201)
def invite(body: Permissions, db: DB, user: User):
    require_role(user, "student")
    if not any(body.model_dump().values()):
        raise HTTPException(422, "Choose a permission to share.")
    code = token_urlsafe(24)
    link = GuardianLink(
        student_id=user.id,
        code_hash=sha256(code.encode()).hexdigest(),
        expires=datetime.now(timezone.utc) + timedelta(minutes=15),
        **body.model_dump(),
    )
    db.add(link)
    db.flush()
    return {**public(link), "code": code}


@router.post("/guardian/accept")
def accept(body: Accept, db: DB, user: User):
    require_role(user, "guardian")
    stmt = (
        update(GuardianLink)
        .where(
            GuardianLink.code_hash == sha256(body.code.encode()).hexdigest(),
            GuardianLink.guardian_id.is_(None),
            GuardianLink.expires > datetime.now(timezone.utc),
            GuardianLink.student_id != user.id,
        )
        .values(guardian_id=user.id, code_hash=None)
        .returning(GuardianLink.id)
    )
    if not db.scalar(stmt):
        raise HTTPException(403, "Invite is invalid, expired or already used.")
    return {"linked": True}


@router.patch("/guardian/links/{link_id}")
def permissions(link_id: str, body: Permissions, db: DB, user: User):
    require_role(user, "student")
    link = db.scalar(
        select(GuardianLink).filter_by(id=link_id, student_id=user.id).with_for_update()
    )
    if not link:
        raise HTTPException(404, "Link unavailable.")
    for name, value in body.model_dump().items():
        setattr(link, name, value)
    return public(link)


@router.delete("/guardian/links/{link_id}")
def revoke(link_id: str, db: DB, user: User):
    link = db.scalar(
        select(GuardianLink)
        .where(
            GuardianLink.id == link_id,
            or_(
                GuardianLink.student_id == user.id, GuardianLink.guardian_id == user.id
            ),
        )
        .with_for_update()
    )
    if not link:
        raise HTTPException(404, "Link unavailable.")
    db.delete(link)
    return {"revoked": True}


@router.get("/guardian/links/{link_id}/summary")
def summary(link_id: str, db: DB, user: User):
    link = signed_link(db, user, link_id, "summary")
    student = account(db, link.student_id)
    return {
        "allocated_minor": student["allocated_minor"],
        "weekly_budget_minor": plan(db, link.student_id)["weekly_minor"],
    }


@router.post("/guardian/links/{link_id}/challenges", status_code=201)
def challenge(link_id: str, body: ChallengeInput, db: DB, user: User):
    link = signed_link(db, user, link_id, "challenges")
    db.add(Challenge(user_id=link.student_id, title=body.title))
    return {"title": body.title}


@router.get("/challenges")
def challenges(db: DB, user: User):
    return [
        {"id": c.id, "title": c.title}
        for c in db.scalars(select(Challenge).filter_by(user_id=user.id))
    ]


@router.put("/guardian/links/{link_id}/allowance")
def schedule(link_id: str, body: Schedule, db: DB, user: User):
    link = signed_link(db, user, link_id, "allowance")
    lock_owner(db, link.student_id)
    row = db.scalar(select(Allowance).filter_by(user_id=link.student_id))
    if row:
        for name, value in body.model_dump().items():
            setattr(row, name, value)
    else:
        db.add(Allowance(user_id=link.student_id, **body.model_dump()))
    return body
