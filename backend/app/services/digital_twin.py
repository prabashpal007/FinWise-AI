from datetime import date, timedelta
from typing import Literal

from pydantic import Field, model_validator

from app.schemas.core import Input, Nonnegative
from app.services.finance import upcoming


class Scenario(Input):
    days: Literal[7, 30, 90, 180] = 30
    daily_spending_minor: Nonnegative = 0
    essential_daily_minor: Nonnegative = 0
    daily_savings_minor: Nonnegative = 0
    allowance_minor: Nonnegative = 0
    allowance_every_days: int = Field(default=7, ge=1, le=180)
    planned_purchase_minor: Nonnegative = 0
    purchase_day: int = Field(default=1, ge=1, le=180)

    @model_validator(mode="after")
    def within_horizon(self):
        if self.planned_purchase_minor and self.purchase_day > self.days:
            raise ValueError("Choose a purchase day within the simulation")
        return self


def simulate(scenario, financials, schedule, today=None):
    today = today or date.today()
    balance = baseline = financials["available_minor"]
    saved = 0
    spent = financials["month_minor"]
    points = [
        {
            "day": 0,
            "baseline_minor": baseline,
            "balance_minor": balance,
            "savings_minor": saved,
        }
    ]
    due = upcoming(schedule, today + timedelta(days=1)) if schedule else None
    goals = []
    for goal in financials["goals"]:
        remaining = max(0, goal["target_minor"] - goal["allocated_minor"])
        goals.append(
            {
                "id": goal["id"],
                "name": goal["name"],
                "remaining_minor": remaining,
                "completion_day": None if remaining else 0,
            }
        )
    for day in range(1, scenario.days + 1):
        current = today + timedelta(days=day)
        # Difference of cumulative totals preserves exact paise over a 30-day window.
        baseline -= spent * day // 30 - spent * (day - 1) // 30
        if current == due:
            baseline += schedule.amount_minor
            due = upcoming(schedule, current + timedelta(days=1))
        if day % scenario.allowance_every_days == 0:
            balance += scenario.allowance_minor
        balance -= scenario.daily_spending_minor + scenario.essential_daily_minor
        if day == scenario.purchase_day:
            balance -= scenario.planned_purchase_minor
        contribution = min(max(0, balance), scenario.daily_savings_minor)
        balance -= contribution
        saved += contribution
        for goal in goals:
            if goal["remaining_minor"] and contribution:
                allocated = min(goal["remaining_minor"], contribution)
                goal["remaining_minor"] -= allocated
                contribution -= allocated
                if goal["remaining_minor"] == 0:
                    goal["completion_day"] = day
        points.append(
            {
                "day": day,
                "baseline_minor": baseline,
                "balance_minor": balance,
                "savings_minor": saved,
            }
        )
    return {
        "points": points,
        "shortfall_minor": max(0, -min(p["balance_minor"] for p in points)),
        "goal_timelines": goals,
        "projected_balance_minor": balance,
        "estimated_savings_minor": saved,
        "assumptions": [
            "Simulation using the available balance after existing savings.",
            "Baseline repeats the last 30 days' average expense and the recorded allowance schedule.",
            "Scenario allowance first arrives after one full selected interval.",
            "New savings are capped by available funds and go to goals in priority order.",
            "Unrecorded expenses, changes in income and surprise costs may change the outcome.",
        ],
    }
