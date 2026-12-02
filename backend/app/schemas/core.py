from datetime import date
from typing import Annotated, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

Amount = Annotated[int, Field(strict=True, gt=0, le=10**11)]
Nonnegative = Annotated[int, Field(strict=True, ge=0, le=10**11)]
Name = Annotated[str, Field(min_length=1, max_length=40, pattern=r"^[\w][\w .&-]*$")]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Entry(Input):
    kind: Literal["income", "expense"]
    amount_minor: Amount
    category: Name
    description: str = Field(default="", max_length=240)
    occurred_on: date
    recurring: Literal["none", "weekly", "monthly"] = "none"

    @field_validator("occurred_on")
    @classmethod
    def past_or_today(cls, value):
        if value > date.today():
            raise ValueError("Use a simulation for future transactions")
        return value


class CategoryInput(Input):
    name: Name


class ProfileInput(Input):
    role: Literal["student", "guardian"] = "student"
    age_range: Literal["10-12", "13-15", "16-18", "adult", "unspecified"] = (
        "unspecified"
    )
    language: Literal["English", "Hindi", "Hinglish"] = "English"
    knowledge_level: Literal["beginner", "intermediate", "advanced"] = "beginner"
    consent: bool
    external_ai: bool = False
    expense_categories: list[Name] = Field(default_factory=list, max_length=20)
    savings_interest: str = Field(default="", max_length=100)


class Schedule(Input):
    amount_minor: Nonnegative
    frequency: Literal["weekly", "monthly"]
    next_date: date


class Goal(Input):
    name: str = Field(min_length=1, max_length=100)
    target_minor: Amount
    target_date: date
    priority: Literal["low", "medium", "high"] = "medium"
    icon: str = Field(default="", max_length=32)


class Allocation(Input):
    amount_minor: Amount


class BudgetInput(Input):
    limits: dict[Name, Nonnegative] = Field(min_length=1, max_length=40)


class Purchase(Input):
    name: str = Field(min_length=1, max_length=100)
    price_minor: Amount
    need: Literal["need", "want", "uncertain"]


class ImportCSV(Input):
    csv: str = Field(max_length=200000, min_length=1)
    confirm: bool = False
