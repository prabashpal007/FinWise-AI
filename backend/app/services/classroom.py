"""Deterministic calculations used by the classroom and shared-expense ledger."""

from decimal import Decimal, ROUND_HALF_UP, localcontext


def allocate(amount, members, method, shares):
    if amount <= 0 or not members or len(set(members)) != len(members):
        raise ValueError("Enter a positive amount and distinct group members.")
    if method == "equal":
        if shares:
            raise ValueError("Equal splits use every member equally.")
        weights = dict.fromkeys(members, 1)
    else:
        if set(shares) != set(members) or any(
            type(v) is not int or v < 0 for v in shares.values()
        ):
            raise ValueError("Enter a nonnegative share for each member.")
        if method == "custom" and sum(shares.values()) == amount:
            return shares.copy()
        if method != "percentage" or sum(shares.values()) != 10000:
            raise ValueError(
                "Custom shares must match the total. Percentages must add to 10,000 basis points."
            )
        weights = shares
    total = sum(weights.values())
    parts = {m: amount * weights[m] // total for m in members}
    order = sorted(members, key=lambda m: (-(amount * weights[m] % total), m))
    for member in order[: amount - sum(parts.values())]:
        parts[member] += 1
    return parts


def settlements(balances):
    if sum(balances.values()) != 0:
        raise ValueError("Group ledger does not balance.")
    debtors = [[m, -v] for m, v in sorted(balances.items()) if v < 0]
    creditors = [[m, v] for m, v in sorted(balances.items()) if v > 0]
    result = []
    i = j = 0
    while i < len(debtors):
        amount = min(debtors[i][1], creditors[j][1])
        result.append(
            {
                "sender_id": debtors[i][0],
                "recipient_id": creditors[j][0],
                "amount_minor": amount,
            }
        )
        debtors[i][1] -= amount
        creditors[j][1] -= amount
        i += debtors[i][1] == 0
        j += creditors[j][1] == 0
    return result


def laboratory(mode, principal, rate, years, monthly):
    with localcontext() as context:
        context.prec = 60
        r = Decimal(rate) / 100
        p = Decimal(principal)
        if mode == "inflation":
            value = p / (1 + r) ** years
            reason = "Purchasing power of the starting balance at a constant fictional annual inflation rate."
        elif mode == "compound":
            value = p
            for _ in range(years):
                value = value * (1 + r) + monthly * 12
            reason = "Interest compounds annually. Monthly contributions are pooled and added at each year end."
        elif mode == "simple":
            value = p * (1 + years * r) + monthly * 12 * years
            reason = "Simple interest is earned only on the original balance."
        elif mode == "diversification":
            value = p / 2 * ((1 + r) ** years + (1 - r) ** years)
            reason = "Half the fictional portfolio rises by the chosen annual rate and half falls by it. Actual assets can both lose value."
        elif mode == "emergency":
            value = p + monthly * 12 * years
            reason = "The reserve adds a fixed monthly contribution. Unexpected costs would reduce this amount."
        else:
            value = p - monthly * 12 * years
            reason = "The starting trip fund covers the entered monthly cost. A negative ending balance represents a funding gap."
        return {
            "ending_minor": int(value.quantize(Decimal(1), rounding=ROUND_HALF_UP)),
            "explanation": reason,
            "simulation": True,
        }
