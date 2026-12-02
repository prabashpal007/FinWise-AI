# Architecture

The browser obtains a bearer token from Supabase Auth or the local demo endpoint. FastAPI verifies it and resolves a profile. A request-scoped SQLAlchemy session owns the unit of work. The browser never connects to financial tables. PostgreSQL RLS and revoked browser grants close direct access through the Supabase data API.

| Boundary | Responsibility |
|---|---|
| React client | Navigation, forms, editable extraction previews, accessible visualizations, session handling |
| Finance service | Integer-paise ledger, allowance calendars, budget caps, reserves, purchase and goal projections |
| Classroom | Seeded original curriculum, server-graded quizzes, progress, recommendations and fictional scenarios |
| Collaboration | Owner-managed group books, largest-remainder rounding and revocable guardian capabilities |
| Intelligence | Educational card retrieval, bounded provider responses, optional transcription and per-account prediction |
| ML package | Synthetic pipeline validation, training, serialization and versioned evaluation |
| Persistence | SQLite for local practice. Alembic-managed PostgreSQL for connected accounts |

### Money and time

Amounts are positive integers denominated in paise. The transaction kind sets direction. Income minus expenses is the recorded balance. Each savings allocation reserves part of that balance once. Available money deducts those reservations. An allowance schedule supplies expected dates and amounts for planning. Recording actual income changes the ledger. Group books and simulations are separate from the personal ledger.

### Group reconciliation

An expense credits its payer with the full amount and debits each member with their assigned share. Fractional paise are distributed by descending remainder with stable member-ID tie-breaking. The settlement calculation pairs net debtors with net creditors until both sides reach zero. Names are user-entered labels. A group belongs to its creator.

### Learning and privacy

Lesson and quiz IDs are deterministic. Each quiz attempt receives immediate feedback. Participation earns XP once per quiz and completion once per lesson. Recommendations consider quiz difficulty, current learning level and a selected savings interest. Guardian privileges require a student-issued invitation accepted by a separate guardian account. The API hashes the one-time code, expires it after 15 minutes, and checks each capability on access. Revocation takes effect on subsequent requests.

### Running at scale

The reference deployment uses one API process. Before increasing the worker count, move request limits to a shared gateway and load-test the data-dependent ML endpoints. Keep the API and database in a reviewed region, paginate larger histories, and verify backup restoration before onboarding students.

