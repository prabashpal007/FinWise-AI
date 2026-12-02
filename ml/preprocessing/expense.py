import re
import unicodedata

WORDS = {
    "food": "canteen lunch snack chips food coffee chai खाना कैंटीन समोसा",
    "transport": "metro train bus ride fare किराया बस",
    "education": "tuition course textbook class किताब",
    "stationery": "pencil pen notebook eraser stationery पेन कॉपी स्टेशनरी",
    "entertainment": "cinema movie concert film",
    "games": "game games arcade",
    "shopping": "shirt shoes clothes",
    "gifts": "gift gifts present",
}


def normalize(text: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", text).casefold().split())


def rule_category(text: str) -> str:
    text = normalize(text)
    for category, keywords in WORDS.items():
        if any(
            re.search(r"(?<!\w)" + word + r"(?!\w)", text) for word in keywords.split()
        ):
            return category
    return "miscellaneous"
