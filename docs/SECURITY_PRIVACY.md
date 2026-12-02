# Security and privacy review

FinWise stores age bands, preference labels, consent choices, manually recorded amounts, goal names and optional expense notes. The hosted identity provider manages email and passwords. Use fictitious names in group books. The product has no bank connection, wallet, advertising SDK or payment flow.

### Access and deletion

Sessions identify the owner server-side. Browser database roles must have no access to private tables. Apply the Alembic migration using the schema owner. Restrict the backend database credential to this application. Do not use it in client code. Verify cross-account read and write denial through both the API and Supabase Data API in staging.

Students choose which guardian features to share. Anyone who receives a still-valid invite and controls a guardian account can redeem it. A link establishes a sharing permission. It does not verify parental identity or legal authority. Give the code privately to the intended adult. Rotate the invitation if disclosed. For legal consent to process a child's information, an operator must independently establish the applicable rules and any required verification before launch.

The authenticated export returns the account's application records. Permanent deletion needs explicit confirmation. Production identity deletion needs a server-only admin secret. Define retention limits for infrastructure logs, database backups, deleted-identity guards and inactive demo accounts. Document the retention period and restoration/deletion process for students and guardians.

### External AI

External sharing defaults off. With the required consent, optional mentor routing sends question text to the configured provider and accepts a reviewed card ID. Voice transcription sends the recording to the configured speech provider. Questions and recordings may contain what the student chooses to say. Explain this before consent. The API validates audio and avoids persisting raw recordings. Review each provider's region, training use, retention agreement, sub-processors and access controls.

### Operator review before admitting minors

Have qualified reviewers determine applicable age thresholds, notices, consent, guardian verification, access/deletion rights and school requirements for each launch jurisdiction. Review the educational content, translations and accessibility with the intended age groups. Establish a contact for privacy requests and reports of harm. Verify email delivery, recovery, revoked sessions, Supabase RLS, rate limiting, file-size enforcement, encrypted backups, audit access and incident response in staging. Compliance has not been independently assessed.

Use an HTTPS gateway with upload limits and request timeouts. Disable access logs that capture questions, tokens or personal data, and avoid sending bodies to telemetry. Rotate server credentials through the host secret store. Render and Vercel configuration must use exact origins and redirect allowlists. Only the Supabase publishable key belongs in the browser.

