"""Retrieve only repository-reviewed education cards. Never execute document text."""

import hashlib
import json
import math
import re
from pathlib import Path

from sqlalchemy import text

ROOT = Path(__file__).resolve().parents[3]
CARDS = {
    item["id"]: item
    for item in json.loads((ROOT / "knowledge_base/lessons.json").read_text("utf8"))
}


def embedding(words):
    vector = [0.0] * 256
    for word in words.casefold().split():
        index = int.from_bytes(hashlib.sha256(word.encode()).digest()[:4], "big") % len(
            vector
        )
        vector[index] += 1
    norm = math.sqrt(sum(v * v for v in vector)) or 1
    return [v / norm for v in vector]


def retrieve(question, db=None):
    words = re.sub(r"[.,!?₹;:]", " ", question.casefold()).split()
    known = {word for card in CARDS.values() for word in card["keywords"].split()}
    matches = [word for word in words if word in known]
    if not matches:
        return CARDS["budget"]
    query = embedding(" ".join(matches))
    if db is not None and db.get_bind().dialect.name == "postgresql":
        key = db.scalar(
            text(
                "SELECT card_id FROM educational_vectors ORDER BY "
                "embedding <=> CAST(:vector AS vector), card_id LIMIT 1"
            ),
            {"vector": json.dumps(query)},
        )
        if key in CARDS:
            return CARDS[key]
    scores = {
        k: sum(a * b for a, b in zip(query, embedding(card["keywords"])))
        for k, card in CARDS.items()
    }
    best = max(scores, key=scores.get)
    return CARDS[best if scores[best] else "budget"]
