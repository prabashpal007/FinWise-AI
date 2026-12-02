"""Original fictional classroom activities. No live links or payment details."""

from uuid import NAMESPACE_URL, uuid5

from sqlalchemy import select

from app.models.education import Achievement, Lesson, Module, Quiz


def stable(kind, name):
    return str(uuid5(NAMESPACE_URL, f"finwise:curriculum:{kind}:{name}"))


# Path, title, concept, worked example, activity, question, alternatives, correct choice, feedback.
CONTENT = [
    (
        "Beginner",
        "What money can do",
        "Money lets people exchange value and save for later.",
        "A notebook costs ₹30. Buying two uses ₹60.",
        "Imagine you have ₹90. Decide how many notebooks to buy.",
        "After buying two, how much remains?",
        ["₹30", "₹60", "₹90"],
        0,
        "₹90 minus ₹60 leaves ₹30.",
    ),
    (
        "Beginner",
        "Needs and wants",
        "A need supports daily life. A want adds enjoyment. Context matters.",
        "A bus ride can be necessary to get home. A game upgrade can usually wait.",
        "Sort a bus fare, lunch and game upgrade by what you need today.",
        "Which cost should a student protect for the journey home?",
        ["Game upgrade", "Bus fare"],
        1,
        "Protecting the fare keeps the journey home possible.",
    ),
    (
        "Beginner",
        "Make pocket money last",
        "Divide an allowance across the days it needs to cover.",
        "₹280 across seven days gives an average of ₹40 a day.",
        "Set aside ₹70 first and divide the rest across the week.",
        "What daily amount remains?",
        ["₹30", "₹40", "₹70"],
        0,
        "₹210 divided by seven is ₹30.",
    ),
    (
        "Beginner",
        "Build a flexible budget",
        "Plan essentials first, then savings and flexible spending.",
        "A school trip budget of ₹500 includes ₹180 for transport and ₹120 for lunch.",
        "Subtract the essential costs before choosing a souvenir.",
        "How much is available for other plans?",
        ["₹320", "₹200", "₹300"],
        1,
        "Transport and lunch use ₹300 in total.",
    ),
    (
        "Beginner",
        "Save for a goal",
        "A target and a date help turn a wish into a weekly plan.",
        "A ₹600 kit is six weeks away. You already saved ₹120.",
        "Divide the amount still needed by six.",
        "What weekly amount reaches the target?",
        ["₹100", "₹120", "₹80"],
        2,
        "₹480 divided by six is ₹80.",
    ),
    (
        "Intermediate",
        "Simple and compound interest",
        "Simple interest uses the starting amount. Compound interest also uses earlier interest.",
        "In a fictional annual model ₹100 growing at 10% becomes ₹110 after one year.",
        "Apply the same rate to ₹110 for a second year.",
        "What is the second-year ending amount?",
        ["₹120", "₹121"],
        1,
        "The second year's interest is ₹11.",
    ),
    (
        "Intermediate",
        "When prices change",
        "Inflation describes an increase in the general price level. Individual prices can move differently.",
        "A fictional basket rises from ₹100 to ₹105.",
        "Compare how much of the basket ₹100 buys now.",
        "With the same ₹100 you can buy…",
        ["Less of this basket", "More of this basket"],
        0,
        "Each unit of the basket costs more.",
    ),
    (
        "Intermediate",
        "Read a bank statement",
        "Statements list money entering and leaving an account.",
        "A fictional statement starts at ₹500, adds ₹100 and records a ₹40 debit.",
        "Calculate its closing balance.",
        "What closing balance should you find?",
        ["₹440", "₹640", "₹560"],
        2,
        "₹500 plus ₹100 minus ₹40 equals ₹560.",
    ),
    (
        "Intermediate",
        "Check a digital payment",
        "A payment approval can move money. Read the recipient, amount and action before agreeing.",
        "A fictional popup calls a debit request a prize.",
        "Read the action aloud before making your choice.",
        "Which action keeps control with you?",
        ["Approve to find out", "Close it and ask a trusted adult"],
        1,
        "You can decline unexpected payment requests.",
    ),
    (
        "Advanced",
        "Diversification in a fictional market",
        "Spreading exposure across different assets changes risk. Losses remain possible.",
        "Two fictional tokens respond differently to a school-fair rainstorm.",
        "Imagine all tokens lose value together.",
        "What can diversification guarantee?",
        ["A gain every time", "No guaranteed gain"],
        1,
        "Different holdings can still fall together.",
    ),
    (
        "Advanced",
        "Plan an emergency buffer",
        "A reserve covers unexpected essentials. Its size depends on your situation.",
        "An unexpected ride home costs ₹60 while your buffer is ₹80.",
        "Calculate the remaining buffer.",
        "How much reserve remains?",
        ["₹140", "₹20"],
        1,
        "₹80 minus ₹60 leaves ₹20.",
    ),
]

FRAUD = [
    (
        "Spot a fake payment link",
        "A fictional message says 'collect your class refund here'.",
        "Verify with the school using a known contact.",
    ),
    (
        "Keep one-time codes private",
        "A pretend caller requests a one-time code to unlock a prize.",
        "Keep the code private and tell a trusted adult.",
    ),
    (
        "Recognize phishing",
        "A pretend school message asks for your password to keep your account.",
        "Open the school service through its usual entry point and report the message.",
    ),
    (
        "Question a QR request",
        "A pretend poster says approving a payment request will release a reward.",
        "Leave the request unapproved and check with a trusted adult.",
    ),
    (
        "Check investment promises",
        "A fictional club promises to double every contribution overnight.",
        "Question guaranteed returns and discuss the message with a trusted adult.",
    ),
    (
        "Pause under pressure",
        "A pretend team captain asks you to send money secretly before lunch.",
        "Contact the captain separately and involve a trusted adult.",
    ),
    (
        "Protect passwords",
        "A fictional classmate wants to borrow your login for a game.",
        "Keep your password private and use separate accounts.",
    ),
]
for title, example, response in FRAUD:
    CONTENT.append(
        (
            "Intermediate",
            title,
            "Urgency, secrecy and requests for credentials deserve a pause.",
            example,
            "Choose how you would respond to this fictional message.",
            "What is the safer action?",
            [response, "Follow the message immediately."],
            0,
            response,
        )
    )


def install_curriculum(db):
    if db.scalar(select(Lesson.id).limit(1)):
        return
    for name in ("Beginner", "Intermediate", "Advanced"):
        db.add(Module(id=stable("path", name), name=name))
    db.flush()
    for (
        path,
        title,
        concept,
        example,
        activity,
        question,
        options,
        answer,
        feedback,
    ) in CONTENT:
        lesson_id = stable("lesson", title)
        db.add(
            Lesson(
                id=lesson_id,
                module_id=stable("path", path),
                title=title,
                explanation=concept,
                example=example,
                activity=activity,
            )
        )
        db.flush()
        db.add(
            Quiz(
                id=stable("quiz", title),
                lesson_id=lesson_id,
                question=question,
                options=options,
                answer=answer,
                feedback=feedback,
            )
        )
    db.add(Achievement(id=stable("badge", "First lesson"), name="First lesson"))
    db.commit()
