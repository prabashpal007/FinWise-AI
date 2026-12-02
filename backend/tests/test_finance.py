from datetime import date, timedelta
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient
from app.core.db import Base, get_db, load_models
from app.main import app


@pytest.fixture
def api():
    load_models()
    eng = create_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(eng)

    def session():
        with Session(eng) as db:
            yield db
            db.commit()

    app.dependency_overrides[get_db] = session
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_db, None)
        eng.dispose()


def token(api):
    res = api.post("/api/v1/auth/demo")
    assert res.status_code == 201, res.text
    return {"Authorization": "Bearer " + res.json()["access_token"]}


def entry(kind="income", minor=10001):
    return dict(
        kind=kind,
        amount_minor=minor,
        category="Food",
        description="School",
        occurred_on=str(date.today()),
    )


def test_isolation_precision_edit_and_delete(api):
    path = "/api/v1/transactions"
    assert api.get(path).status_code == 401
    assert api.get(path, headers={"Authorization": "Bearer bogus"}).status_code == 401
    a, b = token(api), token(api)
    res = api.post(path, headers=a, json=entry())
    assert res.status_code == 201, res.text
    item = path + "/" + res.json()["id"]
    assert api.post(path, headers=a, json=entry()).status_code == 409
    assert api.post(path, headers=a, json=entry(minor=1.1)).status_code == 422
    assert api.get(path, headers=b).json()["total"] == 0
    assert api.delete(item, headers=b).status_code == 404
    assert api.patch(item, headers=a, json=entry(minor=10002)).status_code == 200
    assert api.post(path, headers=a, json=entry("expense", 3)).status_code == 201
    assert api.get("/api/v1/dashboard", headers=a).json()["available_minor"] == 9999
    assert api.delete(item, headers=a).status_code == 204


def test_budget_allocations_and_purchase(api):
    h = token(api)

    def req(url, **kw):
        return api.post("/api/v1/" + url, headers=h, **kw)
    req("transactions", json=entry())
    goal = req(
        "savings",
        json=dict(
            name="Trip",
            target_minor=9000,
            target_date=str(date.today() + timedelta(days=90)),
        ),
    ).json()
    assert (
        req(
            "savings/" + goal["id"] + "/allocate", json={"amount_minor": 8000}
        ).status_code
        == 200
    )
    assert (
        req(
            "savings/" + goal["id"] + "/allocate", json={"amount_minor": 2000}
        ).status_code
        == 409
    )
    assert req("transactions", json=entry("expense", 3000)).status_code == 409
    budget = api.get("/api/v1/budgets", headers=h).json()
    assert sum(budget["limits"].values()) + budget["savings_minor"] <= 2001
    assert (
        api.put(
            "/api/v1/budgets", headers=h, json={"limits": {"Food": 2002}}
        ).status_code
        == 422
    )
    assert (
        req(
            "purchase", json={"name": "Pen", "price_minor": 2100, "need": "need"}
        ).json()["affordable"]
        is False
    )


def test_csv_preview_duplicate_and_recurrence(api):
    h = token(api)
    path = "/api/v1/transactions"
    record = entry("expense", 123)
    record.update(
        recurring="weekly", occurred_on=str(date.today() - timedelta(days=15))
    )
    assert api.post(path, headers=h, json=record).status_code == 201
    assert api.post(path + "/recurring", headers=h).json() == {"created": 2}
    assert api.post(path + "/recurring", headers=h).json() == {"created": 0}
    data = api.get(path + "/export", headers=h).text
    fresh = token(api)
    assert (
        api.post(path + "/import", headers=fresh, json={"csv": data}).json()["saved"]
        == 0
    )
    assert (
        api.post(
            path + "/import", headers=fresh, json={"csv": data, "confirm": True}
        ).json()["saved"]
        == 3
    )
    assert (
        api.post(
            path + "/import", headers=fresh, json={"csv": data, "confirm": True}
        ).json()["duplicates"]
        == 3
    )


def test_account_export_delete(api):
    h = token(api)
    assert api.get("/api/v1/account/export", headers=h).json()["data"]["profiles"]
    assert api.delete("/api/v1/account", headers=h).status_code == 422
    assert api.delete("/api/v1/account?confirm=true", headers=h).status_code == 204
    assert api.get("/api/v1/profile", headers=h).status_code == 401
