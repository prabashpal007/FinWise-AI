# Development status

Last verified: 2026-12-02

## Current state
All 7 implementation milestones are complete and verified locally in demo mode (`APP_MODE=demo` with isolated SQLite persistence):

- **Backend (`backend/`)**: FastAPI `/api/v1` service covering identity/profile/consent, integer-paise ledger, CSV preview/export, recurring entries, allowance schedules, category budgets, savings goals & allocations, purchase advisor, grounded multilingual mentor (`en` / `hi` / `hinglish`), voice/text expense extraction & WAV transcription validation, ML predictions/classification/anomaly dismissal, digital twin simulation, classroom curriculum/quizzes/money lab, shared group books with largest-remainder rounding & settlement calculation, opt-in revocable guardian links, and account JSON export / permanent deletion.
- **ML & Knowledge Base (`ml/`, `knowledge_base/`)**: Synthetic expense classifier (`ml/artifacts/expense-v1.joblib` verified by SHA-256 against `ml/evaluation/expense-v1.json`), chronological spending forecast (`7-day mean`, `linear regression`, `random forest`), median-deviation + Isolation Forest anomaly detection, and reviewed multilingual education cards (`knowledge_base/lessons.json`).
- **Frontend (`frontend/`)**: Complete React 18 + TypeScript + Tailwind CSS + Framer Motion + Recharts + TanStack Query + React Router v6 client:
  - Welcome & Demo/Supabase auth entry (`WelcomePage.tsx`)
  - Onboarding profile & consent setup (`OnboardingPage.tsx`)
  - Responsive navigation shell with persistent Dark/Light theme (`AppShell.tsx`, `useTheme.tsx`)
  - Financial Overview dashboard with real API-backed KPIs, Cashflow & Category charts, Goal/Budget progress, and explicit synthetic practice month loader (`DashboardPage.tsx`)
  - Ledger & Quick Voice/Text Entry with ML category suggestion, duplicate `409` confirmation, editable NLP extraction preview, WAV upload consent gate, recurring sync, and CSV import/export (`LedgerPage.tsx`)
  - Budgets, Allowance Schedule, Savings Goals, and Purchase Advisor (`PlanningPage.tsx`)
  - Grounded Multilingual AI Mentor, ML Spending Forecast & Alert Dismissal, and Digital Twin Simulator (`MentorPage.tsx`)
  - Financial Classroom, Server-Graded Quizzes, Fraud Practice, and Fictional Money Lab (`LearnPage.tsx`)
  - Shared Group Books with Equal / Percentage / Custom splits and settlement plan (`GroupsPage.tsx`)
  - Guardian Companion Hub (`GuardianPage.tsx`) and Student Sharing, Preferences & Privacy Controls (`SettingsPage.tsx`)

## Verification status
- `ruff check backend ml knowledge_base`: Passed (0 errors).
- `pytest -q backend/tests ml/tests`: 21 passed.
- `frontend` `npm run lint` (`eslint src`): Passed.
- `frontend` `npm run test` (`vitest run tests/unit.test.ts`): 4 passed.
- `frontend` `npm run build` (`tsc --noEmit && vite build`): Passed.
- `frontend` `npm run e2e` (`playwright test`): 2 E2E workflows passed (student end-to-end journey + two-account guardian invite/summary/challenge/revocation) and verified via 9 full-page browser screenshots in dark & light modes.

## External configuration still required for production
To run in `APP_MODE=production`, configure `.env` from `.env.example` with:
- `DATABASE_URL` (PostgreSQL with Alembic migrations applied)
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (and frontend `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`)
- Optional external AI providers (`LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`, `WHISPER_BASE_URL`, `WHISPER_MODEL`, `WHISPER_API_KEY`)
- Production hosting/deployment requires explicit operator approval and staging verification (`docs/SECURITY_PRIVACY.md`).
