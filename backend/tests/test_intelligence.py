import io
import wave
from datetime import date

import httpx
import pytest
from fastapi import HTTPException

from app.services.digital_twin import Scenario, simulate
from app.services.expense_voice import extract, transcribe
from app.services.mentor import mentor


def test_currency_extraction_is_a_multi_item_preview():
    parsed = extract(
        "I spent 80 rupees in the canteen and 50.05 rupees on stationery.",
        date(2026, 6, 30),
    )
    assert parsed["requires_confirmation"]
    assert [r["amount_minor"] for r in parsed["transactions"]] == [8000, 5005]
    assert parsed["transactions"][-1]["category"].lower() == "stationery"
    assert (
        extract("कल ₹८० कैंटीन और ५० पेन", date(2026, 6, 30))["transactions"][0]["date"]
        == "2026-06-29"
    )
    with pytest.raises(HTTPException):
        extract("40 or 50")


def test_source_and_account_facts_are_server_owned(monkeypatch):
    monkeypatch.setenv("LLM_BASE_URL", "https://provider.invalid/v1")
    monkeypatch.setenv("LLM_API_KEY", "testing")
    monkeypatch.setattr(
        httpx,
        "post",
        lambda *a, **k: httpx.Response(
            200,
            request=httpx.Request("POST", "https://provider.invalid"),
            json={"choices": [{"message": {"content": "Your balance is ₹99999."}}]},
        ),
    )
    result = mentor("Can I afford headphones?", "en", {"available_minor": 25401}, True)
    assert "₹254.01" in result["answer"] and "99999" not in result["answer"]
    assert result["sources"] and result["mode"] == "local"


def test_provider_timeout_preserves_safe_education(monkeypatch):
    def timeout(*args, **kwargs):
        raise httpx.ReadTimeout("network unavailable")

    monkeypatch.setenv("LLM_BASE_URL", "https://provider.invalid/v1")
    monkeypatch.setenv("LLM_API_KEY", "testing")
    monkeypatch.setattr(httpx, "post", timeout)
    result = mentor("compound interest", "hi", {}, True)
    assert result["mode"] == "local" and "ब्याज" in result["answer"]
    assert not mentor("which crypto to trade?", "hinglish", {}, True)["sources"]


def recording(frames=10):
    data = io.BytesIO()
    with wave.open(data, "wb") as f:
        f.setparams((1, 2, 16000, frames, "NONE", "not compressed"))
        f.writeframes(bytes(2 * frames))
    return data.getvalue()


def test_voice_validation_and_provider_failure(monkeypatch):
    with pytest.raises(HTTPException) as error:
        transcribe(b"invalid")
    assert error.value.status_code == 422
    with pytest.raises(HTTPException) as error:
        transcribe(recording(16000 * 61))
    assert error.value.status_code == 422
    monkeypatch.delenv("WHISPER_API_KEY", raising=False)
    with pytest.raises(HTTPException) as error:
        transcribe(recording())
    assert error.value.status_code == 503


def test_projection_preserves_accounting_and_goal_priority():
    scenario = Scenario(days=7, daily_savings_minor=45, daily_spending_minor=15)
    financials = {
        "available_minor": 100,
        "month_minor": 30,
        "goals": [
            {"id": str(n), "name": "Goal", "target_minor": 50, "allocated_minor": 0}
            for n in range(2)
        ],
    }
    result = simulate(scenario, financials, None)
    assert result["points"][1] == {
        "day": 1,
        "balance_minor": 40,
        "savings_minor": 45,
        "baseline_minor": 99,
    }
    assert result["goal_timelines"][0]["completion_day"] == 2
    assert result["goal_timelines"][1]["completion_day"] is None
    assert result["estimated_savings_minor"] == 70
    assert result["shortfall_minor"] == 75


def test_personalized_money_math_and_explicit_assumption():
    funds = {"available_minor": 10033}
    assert (
        "₹90.32" in mentor("Can I afford headphones for ₹10.01?", "en", funds)["answer"]
    )
    answer = mentor("How can I save 2,000 rupees?", "en", funds)["answer"]
    assert "eight weeks" in answer and "₹250.00" in answer


def test_provider_success_uses_reviewed_content_and_minimal_audio(monkeypatch):
    monkeypatch.setenv("LLM_BASE_URL", "https://provider.invalid/v1")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setenv("WHISPER_BASE_URL", "https://provider.invalid/v1")
    monkeypatch.setenv("WHISPER_API_KEY", "test")

    def provider(url, **options):
        if url.endswith("audio/transcriptions"):
            assert options["files"]["file"][1] == recording()
            body = {"text": "40 rupees for lunch"}
        else:
            assert "private-ledger-note" not in str(options["json"])
            body = {"choices": [{"message": {"content": "interest"}}]}
        return httpx.Response(200, request=httpx.Request("POST", url), json=body)

    monkeypatch.setattr(httpx, "post", provider)
    response = mentor("Interest?", "hinglish", {"note": "private-ledger-note"}, True)
    assert response["mode"] == "provider-assisted" and "₹121" in response["answer"]
    voice = transcribe(recording() + b"unrelated trailing metadata")
    assert voice["requires_confirmation"] and voice["transactions"][0]["amount_minor"] == 4000


def test_student_api_isolation_and_voice_consent():
    from fastapi.testclient import TestClient
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    from sqlalchemy.pool import StaticPool
    from app.core.db import Base, get_db, load_models
    from app.main import app

    load_models()
    engine = create_engine(
        "sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False}
    )
    Base.metadata.create_all(engine)

    def session():
        with Session(engine) as db:
            yield db
            db.commit()

    app.dependency_overrides[get_db] = session
    try:
        client = TestClient(app, base_url="http://testserver/api/v1/")

        def login():
            return {
                "Authorization": "Bearer "
                + client.post("auth/demo").json()["access_token"]
            }

        owner, other = login(), login()
        entry = {
            "occurred_on": date.today().isoformat(),
            "description": "Snack",
            "kind": "expense",
            "category": "Food",
            "amount_minor": 14,
        }
        item_id = client.post("transactions", headers=owner, json=entry).json()["id"]
        path = "predictions/alerts/" + item_id + "/dismiss"
        assert client.post(path, headers=other).status_code == 404
        assert client.post(path, headers=owner).status_code == 200
        assert (
            client.get("predictions", headers=other).json()["forecast"]["observed_days"]
            == 0
        )
        assert (
            client.get("predictions", headers=owner).json()["forecast"]["observed_days"]
            == 1
        )
        assert client.get("predictions").status_code == 401
        result = client.post(
            "voice/transcribe",
            headers=owner,
            files={"file": ("note.wav", recording(), "audio/wav")},
            data={"share_with_provider": True},
        )
        assert result.status_code == 403
        assert client.post(
            "voice/extract", headers=owner, json={"text": "10 rupees for lunch"}
        ).json()["requires_confirmation"]
        assert client.get("transactions", headers=owner).json()["total"] == 1
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()
