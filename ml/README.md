# FinWise ML and educational intelligence

Run from the repository root with the backend environment activated.

```powershell
python -m pip install -r ml/requirements.txt
python -m ml.training.classifier
python -m ml.training.evaluate_spending
python -m pytest ml/tests
```

The classifier uses normalized notes, TF-IDF unigrams/bigrams and logistic regression. A seeded, stratified holdout produces a confusion matrix and class-wise precision, recall and F1 in `evaluation/expense-v1.json`. Its small, invented dataset validates the pipeline only. Low confidence (below 0.50) uses a keyword suggestion. Students can change the category before saving. The backend reads the locally generated joblib file only when its hash matches the report. Restart the API after retraining. Treat all artifacts and manifests as trusted build outputs.

Forecasting fills unrecorded days with zero from the first observed expense, within a trailing year. This assumes missing entries mean no spending. A rolling seven-day mean is available after 14 days. At 84 days the service evaluates linear regression and a seeded random forest with seven lagged daily totals. A chronological validation block selects the estimator by MAE. A later, untouched test block reports MAE and RMSE for one-day-ahead estimates. The displayed range uses the 90th percentile of absolute holdout errors and has no guaranteed coverage.

Unusual-spending detection compares a transaction to prior dates within the same category. Five prior observations enable a median deviation rule and 32 enable an additional Isolation Forest. Alerts cover the most recent 20 records and can be dismissed by their owner. No student data is pooled across accounts. Learning recommendations are selected by the education service.

The mentor retrieves from reviewed, multilingual cards in `knowledge_base/lessons.json`. PostgreSQL uses pgvector cosine distance over deterministic 256-dimensional hashed token vectors. Apply `supabase/education_vectors.sql` after the database migration and grant the restricted backend role SELECT on educational_vectors. For SQLite the service computes cosine similarity locally. This is a lexical model with limited vocabulary. An optional OpenAI-compatible provider can select a reviewed card. Its free-form output is discarded. Server-owned templates insert actual account totals and citations. Provider requests require both profile permission and explicit per-request consent. Private conversations are transient by default.

Speech transcription supports PCM16 WAV at 8–48 kHz, one or two channels, at most 60 seconds and 4 MiB. The backend validates the audio before sending it to a configured HTTPS Whisper-compatible endpoint. Raw audio is never written to the application database. FastAPI multipart handling may spool incoming files temporarily. Provider retention is subject to the operator's agreement. Students review parsed rows before submitting them through the transaction API. The local parser handles one numeric amount per clause in English, Hindi and Hinglish, with optional ISO dates and yesterday/कल. Spelled-out number words require manual correction.

All scenario balances are integer paise. The current-habit line holds recorded allowance and average spending constant. The scenario line applies the user's hypothetical values, deducts purchases on their nominated day, and distributes achievable savings to goals by priority. A negative balance represents an unfunded shortfall. Simulations never update the ledger.

