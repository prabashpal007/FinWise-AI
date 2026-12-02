import io
import os
import re
import wave
from datetime import date, timedelta
from decimal import Decimal

import httpx
from fastapi import HTTPException

from ml.preprocessing.expense import rule_category

MAX_BYTES = 4 * 1024 * 1024
NUMBER = re.compile(r"(?<![\d.,-])\d+(?:,\d{3})*(?:\.\d{1,2})?(?![.,]\d|\d)")
DATE = re.compile(r"\b\d{4}-\d{2}-\d{2}\b")


def extract(text, today=None):
    today = today or date.today()
    results = []
    for clause in re.split(r"\s+(?:and|aur|और|फिर)\s+|[;\n]", text.strip(), flags=re.I):
        day = today
        explicit = DATE.search(clause)
        if explicit:
            try:
                day = date.fromisoformat(explicit.group())
            except ValueError:
                raise HTTPException(
                    422, "Use a valid date in YYYY-MM-DD format"
                ) from None
            clause = DATE.sub("", clause)
        elif re.search(r"\b(?:yesterday|kal)\b|कल", clause, re.I):
            day -= timedelta(days=1)
        numbers = list(NUMBER.finditer(clause))
        if len(numbers) != 1:
            raise HTTPException(
                422,
                "Use one price per item and separate items with 'and', 'aur' or 'और'.",
            )
        amount = int(Decimal(numbers[0].group().replace(",", "")) * 100)
        if not 0 < amount <= 100_000_000:
            raise HTTPException(422, "Check the expense amount")
        results.append(
            {
                "amount_minor": amount,
                "category": rule_category(clause).title(),
                "description": clause.strip()[:240],
                "date": day.isoformat(),
            }
        )
    return {"requires_confirmation": True, "transactions": results}


def transcribe(data):
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "Recording exceeds 4 MiB")
    try:
        with wave.open(io.BytesIO(data)) as reader:
            frames, rate = reader.getnframes(), reader.getframerate()
            width, channels = reader.getsampwidth(), reader.getnchannels()
            if (
                not 8000 <= rate <= 48000
                or channels not in {1, 2}
                or width != 2
                or not 0 < frames <= rate * 60
            ):
                raise ValueError()
            samples = reader.readframes(frames)
            if len(samples) != frames * channels * width:
                raise ValueError()
    except (EOFError, ValueError, wave.Error):
        raise HTTPException(
            422, "Use a PCM16 WAV recording of at most 60 seconds"
        ) from None
    # Strip optional metadata and any trailing payload before external transcription.
    cleaned = io.BytesIO()
    with wave.open(cleaned, "wb") as writer:
        writer.setparams((channels, width, rate, frames, "NONE", "not compressed"))
        writer.writeframes(samples)
    base = os.environ.get("WHISPER_BASE_URL", "").rstrip("/")
    key = os.environ.get("WHISPER_API_KEY", "")
    if not base.startswith("https://") or not key:
        raise HTTPException(
            503, "Voice transcription is unavailable. Type your expense to continue."
        )
    try:
        result = httpx.post(
            base + "/audio/transcriptions",
            headers={"Authorization": "Bearer " + key},
            data={"model": os.getenv("WHISPER_MODEL", "whisper-1")},
            files={"file": ("expense.wav", cleaned.getvalue(), "audio/wav")},
            timeout=20,
        )
        result.raise_for_status()
        text = result.json()["text"]
        if not isinstance(text, str) or not 0 < len(text.strip()) <= 1000:
            raise ValueError()
        return {"text": text, **extract(text)}
    except (httpx.HTTPError, KeyError, ValueError, TypeError):
        raise HTTPException(
            503, "Transcription failed. Type your expense to continue."
        ) from None
