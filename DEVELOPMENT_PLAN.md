# FinWise AI implementation plan
The React client talks to a versioned FastAPI service. The service owns identity checks, consent and integer-paise accounting. Supabase hosts production identity and PostgreSQL. Local demo sessions use isolated SQLite records. A separate Python ML package trains and evaluates models independently of API startup.

| Milestone | Deliverable | Verification gate |
|---|---|---|
| 1 | Identity, profiles, migrations, dashboard and ledger | Authorization, CRUD, precision and isolation tests |
| 2 | Allowance, budget, savings and purchase decisions | Allocation bounds, dates and balance reconciliation |
| 3 | Grounded mentor and voice-assisted entry | Provider failure, consent, confirmation and safe output |
| 4 | Classification, forecasting, unusual spending and scenarios | Reproducible training, chronological evaluation and simulation tests |
| 5 | Lessons, quizzes, fraud practice and fictional money lab | Server grading, repeat attempts and calculated outcomes |
| 6 | Group ledger and opt-in guardian links | Exact splits, settlement reconciliation, permission and revocation |
| 7 | Integration, accessibility, deployment preparation | Build, lint, automated tests and local browser workflows |

Each milestone is verified against its dependencies. Live services require a separately configured staging environment. Deployment requires explicit approval.
