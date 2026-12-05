# P7 — Staging, recovery, and pilot release

[Task index and PR checklist](README.md)

- [ ] **P7.1 — Isolated staging.** Prepare separate Worker/D1 bindings, secrets, callback URLs, and limits. Apply migrations and smoke-test sign-in, tenant isolation, review, suppression, and dispatch pause using synthetic records and authorized test mailboxes.
- [ ] **P7.2 — Operability and rollback.** Add the operational logs and alerts called for in the implementation plan. Rehearse D1 restore in a separate database, code rollback, send pause, mailbox revocation, and quota exhaustion. Document the forward-fix path for schema changes.
- [ ] **P7.3 — Release evidence.** Record the exact commit, migration results, permission tests, send and reply evidence, concurrency tests, recovery rehearsal, and remaining gates. Have Antigravity review the evidence and Desktop Codex confirm the integrated workflow.
- [ ] **P7.4 — Pilot rollout.** Deploy and enable sending only after the pilot cohort, spend, provider access, and release gates are approved. Start with the agreed cohort and pause dispatch if safety checks fail.
