# API reference

Start the API and visit [interactive Swagger documentation](http://127.0.0.1:8000/docs) or download the [OpenAPI schema](http://127.0.0.1:8000/openapi.json). The API prefix is `/api/v1`. Health and readiness use `/health` and `/ready`.

In demo mode, POST to `/api/v1/auth/demo` and send the returned access token in `Authorization: Bearer <token>`. In production, sign in through Supabase and send the access token the same way. Start with `GET /api/v1/profile` and complete onboarding with `PUT /api/v1/profile`.

| Workflow | Resources below /api/v1 |
|---|---|
| Ledger | /transactions, /transactions/import, /transactions/export, /transactions/recurring, /categories |
| Planning | /dashboard, /allowances, /budgets, /savings, /purchase |
| Education | /learning, /quizzes/{lesson_id}, /challenges, /simulations/lab |
| Intelligence | /mentor, /voice/extract, /voice/transcribe, /predictions, /predictions/classify, /simulations/twin |
| Collaboration | /groups, /groups/{id}/expenses, /guardian/invites, /guardian/accept, /guardian/links |
| Privacy | /account/export, /account |

Transaction amounts and splits use integer paise. For example, ₹80.50 is 8050. Percent splits use basis points that total 10000. Dates use YYYY-MM-DD. Uploaded audio uses multipart form data. Review extracted expenses before writing to the ledger. A 409 on a possible duplicate requires an explicit user decision. A 429 signals temporary throttling.

### Try an isolated local account

```powershell
$base = 'http://127.0.0.1:8000/api/v1'
$demo = Invoke-RestMethod -Method Post -Uri "$base/auth/demo"
$headers = @{ Authorization = "Bearer $($demo.access_token)" }
$entry = @{ kind='income'; amount_minor=50000; category='Allowance'; description='Weekly allowance'; occurred_on=(Get-Date -Format yyyy-MM-dd) }
Invoke-RestMethod -Method Post -Uri "$base/transactions" -Headers $headers -ContentType application/json -Body ($entry | ConvertTo-Json)
Invoke-RestMethod -Uri "$base/dashboard" -Headers $headers
```

