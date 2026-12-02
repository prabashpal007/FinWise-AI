from datetime import datetime, timedelta, timezone

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api import education, guardian
from app.core.db import Base, get_db
from app.models.core import Profile
from app.models.education import GuardianLink
from app.security.auth import current_user
from app.services.classroom import allocate, laboratory, settlements


@pytest.fixture
def classroom():
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine, expire_on_commit=False)
    with sessions.begin() as db:
        for name, role in (
            ("ava", "student"),
            ("lee", "guardian"),
            ("sam", "student"),
            ("other", "guardian"),
        ):
            db.add(Profile(id=name, role=role, consent=True))
    identity = ["ava"]

    # Application handlers may commit a complete transaction themselves.
    def session():
        with sessions() as db:
            yield db
            db.commit()

    def principal():
        with sessions() as db:
            return db.get(Profile, identity[0])

    app = FastAPI()
    app.include_router(education.router)
    app.include_router(guardian.router)
    app.dependency_overrides[get_db] = session
    app.dependency_overrides[current_user] = principal
    with TestClient(app) as client:
        yield client, identity, sessions
    engine.dispose()


def test_rounding_and_settlement():
    members = ["a", "b", "c"]
    for total in range(1, 145):
        for method, shares in [
            ("equal", {}),
            ("percentage", dict(a=7000, b=1500, c=1500)),
        ]:
            parts = allocate(total, members, method, shares)
            assert sum(parts.values()) == total
            balances = {m: -v for m, v in parts.items()}
            balances["c"] += total
            for payment in settlements(balances):
                balances[payment["sender_id"]] += payment["amount_minor"]
                balances[payment["recipient_id"]] -= payment["amount_minor"]
            assert not any(balances.values())
    with pytest.raises(ValueError):
        allocate(100, members, "custom", dict(a=49, b=50, c=0))


def test_group_isolation(classroom):
    client, identity, _ = classroom
    group = client.post(
        "/groups", json={"name": "Science fair", "members": ["A", "B"]}
    ).json()
    path = "/groups/" + group["id"]
    body = dict(
        description="Materials",
        amount_minor=101,
        payer_id=group["members"][0]["id"],
        method="equal",
    )
    response = client.post(path + "/expenses", json=body)
    assert response.status_code == 201
    assert sum(response.json()["balances"].values()) == 0
    identity[0] = "sam"
    assert client.get(path).status_code == 404
    assert client.post(path + "/expenses", json=body).status_code == 404


def test_grade_and_lab(classroom):
    client, _, _ = classroom
    lesson = client.get("/learning").json()["lessons"][0]
    assert "answer" not in lesson
    path = "/quizzes/" + lesson["id"]
    assert client.post(path, json={"choice": 1}).json()["xp"] == 5
    assert client.post(path, json={"choice": 0}).json()["xp"] == 25
    assert client.post(path, json={"choice": 0}).json()["xp"] == 25
    assert client.get("/learning").json()["badges"] == ["First lesson"]
    assert laboratory("compound", 10000, 10, 2, 0)["ending_minor"] == 12100


def test_scoped_consent_and_revocation(classroom):
    client, identity, _ = classroom
    link = client.post("/guardian/invites", json={"summary": True}).json()
    path = "/guardian/links/" + link["id"]
    identity[0] = "lee"
    assert client.get(path + "/summary").status_code == 403
    assert (
        client.post("/guardian/accept", json={"code": link["code"]}).status_code == 200
    )
    assert (
        client.post("/guardian/accept", json={"code": link["code"]}).status_code == 403
    )
    assert set(client.get(path + "/summary").json()) == {
        "allocated_minor",
        "weekly_budget_minor",
    }
    assert (
        client.post(
            path + "/challenges", json={"title": "Learn about saving"}
        ).status_code
        == 403
    )
    identity[0] = "other"
    assert client.get(path + "/summary").status_code == 403
    assert client.delete(path).status_code == 404
    identity[0] = "ava"
    assert client.patch(path, json={"challenges": True}).status_code == 200
    identity[0] = "lee"
    assert client.get(path + "/summary").status_code == 403
    assert (
        client.post(
            path + "/challenges", json={"title": "Learn about saving"}
        ).status_code
        == 201
    )
    assert client.delete(path).status_code == 200
    assert client.post(path + "/challenges", json={"title": "Read"}).status_code == 403


def test_expired_invite(classroom):
    client, identity, sessions = classroom
    link = client.post("/guardian/invites", json={"allowance": True}).json()
    with sessions.begin() as db:
        db.get(GuardianLink, link["id"]).expires = datetime.now(
            timezone.utc
        ) - timedelta(seconds=1)
    identity[0] = "lee"
    assert (
        client.post("/guardian/accept", json={"code": link["code"]}).status_code == 403
    )
