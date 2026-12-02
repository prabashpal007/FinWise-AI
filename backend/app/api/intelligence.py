from datetime import date, timedelta
from functools import lru_cache
from typing import Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.db import ROOT, get_db
from app.models.core import Allowance, Profile, Transaction
from app.models.intelligence import FinancialInsight
from app.schemas.core import Input
from app.security.auth import current_user
from app.services.digital_twin import Scenario, simulate
from app.services.expense_voice import MAX_BYTES, extract, transcribe
from app.services.finance import lock_owner, owned, summary
from app.services.mentor import mentor
from ml.inference.predict import classify, daily_series, forecast, unusual

router = APIRouter(tags=["Education and intelligence"])


def learner(user: Profile = Depends(current_user)):
    if not user.consent or user.role != "student":
        raise HTTPException(403, "A student profile with consent is required")
    return user


class TextInput(Input):
    text: str = Field(min_length=1, max_length=1000)


class Question(Input):
    question: str = Field(min_length=1, max_length=700)
    language: Literal["en", "hi", "hinglish"] = "en"
    share_with_provider: bool = False


@router.post("/mentor")
def ask(body: Question, user=Depends(learner), db: Session = Depends(get_db)):
    return mentor(
        body.question,
        body.language,
        summary(db, user.id),
        share=body.share_with_provider and user.external_ai,
        db=db,
    )


@router.post("/voice/extract")
def preview(body: TextInput, user=Depends(learner)):
    return extract(body.text)


@router.post("/voice/transcribe")
def voice(
    file: UploadFile = File(...),
    share_with_provider: bool = Form(False),
    user=Depends(learner),
):
    if not user.external_ai or not share_with_provider:
        raise HTTPException(
            403, "Enable external AI sharing and confirm sending this recording"
        )
    if file.content_type not in {"audio/wav", "audio/wave", "audio/x-wav"}:
        raise HTTPException(415, "Choose a WAV recording")
    return transcribe(file.file.read(MAX_BYTES + 1))


@router.post("/simulations/twin")
def twin(body: Scenario, user=Depends(learner), db: Session = Depends(get_db)):
    return simulate(
        body, summary(db, user.id), db.scalar(owned(db, Allowance, user.id))
    )


@lru_cache(maxsize=1)
def trained_classifier():
    import hashlib
    import json
    import joblib

    path = ROOT / "ml/artifacts/expense-v1.joblib"
    report = ROOT / "ml/evaluation/expense-v1.json"
    if path.is_file() and report.is_file():
        expected = json.loads(report.read_text("utf8")).get("artifact_sha256")
        if hashlib.sha256(path.read_bytes()).hexdigest() == expected:
            # Load only the operator-generated artifact paired with the tracked manifest.
            return joblib.load(path)
    return None


@router.post("/predictions/classify")
def suggest_category(body: TextInput, user=Depends(learner)):
    return classify(body.text, trained_classifier())


@router.get("/predictions")
def predictions(user=Depends(learner), db: Session = Depends(get_db)):
    today = date.today()
    entries = db.scalars(
        owned(db, Transaction, user.id).where(
            Transaction.kind == "expense",
            Transaction.occurred_on.between(today - timedelta(days=364), today),
        )
    ).all()
    dismissed = set(
        db.scalars(
            select(FinancialInsight.transaction_id).where(
                FinancialInsight.user_id == user.id
            )
        )
    )
    return {
        "forecast": forecast(daily_series(entries, today)),
        "alerts": unusual(entries, dismissed),
    }


@router.post("/predictions/alerts/{transaction_id}/dismiss")
def dismiss(transaction_id: str, user=Depends(learner), db: Session = Depends(get_db)):
    lock_owner(db, user.id)
    entry = db.scalar(
        owned(db, Transaction, user.id).where(
            Transaction.id == transaction_id, Transaction.kind == "expense"
        )
    )
    if not entry:
        raise HTTPException(404, "Expense not found")
    existing = db.scalar(
        owned(db, FinancialInsight, user.id).where(
            FinancialInsight.transaction_id == transaction_id
        )
    )
    if existing is None:
        db.add(FinancialInsight(user_id=user.id, transaction_id=transaction_id))
        db.flush()
    return {"dismissed": True}
