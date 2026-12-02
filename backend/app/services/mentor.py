import os
import re
from decimal import Decimal

import httpx

from app.services.educational_rag import CARDS, retrieve

BLOCK = re.compile(
    r"invest|trad(?:e|ing)|crypto|bitcoin|gambl|betting|loan|borrow|casino|stocks?|satta|udhaar|निवेश|कर्ज|शेयर|सट्टा|उधार|जुआ",
    re.I,
)
REDIRECT = {
    "en": "I can help you learn budgeting and saving. For decisions involving risky investments, bets or borrowing, talk with a trusted adult.",
    "hi": "मैं बजट और बचत में मदद कर सकता हूँ। जोखिम भरे निवेश, सट्टे या उधार के बारे में किसी भरोसेमंद बड़े से बात करो।",
    "hinglish": "Main budgeting aur saving mein help kar sakta hoon. Risky investments, betting ya borrowing ke liye trusted adult se baat karo.",
}


def provider_card(question, fallback):
    """The provider can choose a reviewed card ID. Free-form output never reaches students."""
    base = os.getenv("LLM_BASE_URL", "").rstrip("/")
    key = os.getenv("LLM_API_KEY")
    if not key or not base.startswith("https://"):
        return fallback, "local"
    try:
        result = httpx.post(
            base + "/chat/completions",
            headers={"Authorization": "Bearer " + key},
            json={
                "model": os.getenv("LLM_MODEL", ""),
                "temperature": 0,
                "max_tokens": 20,
                "messages": [
                    {
                        "role": "system",
                        "content": "Choose a financial education card ID for the question. "
                        "Reply with only one ID from: " + ", ".join(CARDS),
                    },
                    {"role": "user", "content": question},
                ],
            },
            timeout=8,
        )
        result.raise_for_status()
        key = result.json()["choices"][0]["message"]["content"].strip()
        if key in CARDS:
            return CARDS[key], "provider-assisted"
    except (
        httpx.HTTPError,
        ValueError,
        TypeError,
        AttributeError,
        IndexError,
        KeyError,
    ):
        pass
    return fallback, "local"


def money(value):
    return f"{'-' if value < 0 else ''}₹{abs(value) // 100:,}.{abs(value) % 100:02d}"


def planning_note(topic, question, lang, financials):
    price = re.search(
        r"(?:₹\s*|rs\.?\s*|inr\s*)(\d[\d,]*(?:\.\d{1,2})?)|"
        r"(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rupees?|रुपये|रुपए|rupaye)",
        question,
        re.I,
    )
    value = (
        int(Decimal((price.group(1) or price.group(2)).replace(",", "")) * 100)
        if price
        else 0
    )
    if topic == "purchase" and value:
        remaining = money(financials["available_minor"] - value)
        return {
            "en": f"At that price, the estimated unallocated balance after purchase is {remaining}, before upcoming essentials.",
            "hi": f"इस कीमत पर खरीद के बाद, आने वाले ज़रूरी खर्च से पहले, अनुमानित बाकी रकम {remaining} होगी।",
            "hinglish": f"Is price par purchase ke baad, upcoming essentials se pehle, estimated balance {remaining} hoga.",
        }[lang]
    if topic == "goals" and value:
        per_week = money((value + 7) // 8)
        return {
            "en": f"Example plan assuming eight weeks and no existing savings: set aside {per_week} each week.",
            "hi": f"आठ हफ्ते और अभी शून्य बचत मानें तो हर हफ्ते {per_week} बचाने होंगे।",
            "hinglish": f"Agar aath weeks hain aur abhi savings zero hai, toh har week {per_week} save karne honge.",
        }[lang]
    if topic == "budget" and financials.get("categories"):
        largest = financials["categories"][0]
        category, amount = largest["category"], money(largest["amount_minor"])
        return {
            "en": f"Your largest recorded spending category over the last 30 days is {category} ({amount}).",
            "hi": f"पिछले 30 दिनों का सबसे बड़ा दर्ज खर्च {category} ({amount}) है।",
            "hinglish": f"Pichhle 30 days mein sabse zyada recorded spending {category} ({amount}) mein hai.",
        }[lang]
    return ""


def mentor(question, lang, summary, share=False, db=None):
    if BLOCK.search(question):
        return {"answer": REDIRECT[lang], "sources": [], "mode": "local"}
    card = retrieve(question, db)
    mode = "local"
    if share:
        card, mode = provider_card(question, card)
    answer = card[lang]
    if card["id"] in {"purchase", "goals", "budget"}:
        available = money(summary["available_minor"])
        fact = {
            "en": f"Your recorded balance after savings allocations is {available}.",
            "hi": f"बचत अलग रखने के बाद तुम्हारी दर्ज रकम {available} है।",
            "hinglish": f"Savings alag rakhne ke baad recorded balance {available} hai.",
        }[lang]
        answer = " ".join(
            filter(
                None, [fact, planning_note(card["id"], question, lang, summary), answer]
            )
        )
    return {
        "answer": answer,
        "sources": [{"title": card["title"], "url": card["url"]}],
        "mode": mode,
    }
