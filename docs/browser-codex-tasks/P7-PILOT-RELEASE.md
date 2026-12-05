# P7 — Staging, recovery, and pilot release

[Task index and PR checklist](README.md)

- [ ] **P7.1 — Isolated staging.** Prepare separate Worker/D1 bindings, secrets, callback URLs, and limits. Apply migrations and smoke-test sign-in, tenant isolation, review, suppression, and dispatch pause using synthetic records and authorized test mailboxes.
- [ ] **P7.2 — Operability and rollback.** Add the operational logs and alerts called for in the implementation plan. Rehearse D1 restore in a separate database, code rollback, send pause, mailbox revocation, and quota exhaustion. Document the forward-fix path for schema changes.
- [ ] **P7.3 — Release evidence.** Record the exact commit, migration results, permission tests, send and reply evidence, concurrency tests, recovery rehearsal, and remaining gates. Have Antigravity review the evidence and Desktop Codex confirm the integrated workflow.
- [ ] **P7.4 — Pilot rollout.** Deploy and enable sending only after the pilot cohort, spend, provider access, and release gates are approved. Start with the agreed cohort and pause dispatch if safety checks fail.

### Local D1 restore rehearsal

From `app/`, run `node scripts/check-d1-restore.mjs` with the lockfile dependencies installed. The script creates two disposable local databases. It migrates the source, seeds a synthetic lead and approved revision, exports SQL with Wrangler, imports into the second database, and compares migration history, lead, message, version and audit rows. It checks foreign keys and edits the restored draft to verify the revision trigger and source isolation.

For a schema incident, first pause affected writes and preserve the current database and migration history. Rehearse an appended corrective migration on a separate restored copy, check foreign keys, revisions and audit records, then apply the reviewed fix to the affected environment. An older Worker build must support the database schema it will encounter. Remote restore, application rollback and connected-mailbox recovery still require staging evidence.
