# P0 — Identity and provider feasibility

[Task index and PR checklist](README.md)

- [ ] **P0.1 — Confirm the baseline.** From `app/`, run `npm ci`, `npm run db:migrate`, `npm run typecheck`, `npm test`, and `npm run build`. Record the starting commit and any existing failures. Trace `/api/session`, workspace route middleware, and local-demo guard behavior in `app/worker/`.
- [ ] **P0.2 — Prove the identity runtime.** Spike the proposed Google sign-in and D1 session lookup with synthetic data. Verify the Worker runtime, session expiry and revocation, and an indexed membership lookup. Record package choices and evidence. If provider access is missing, separate the locally proven contract from the pending live login test.

## Provider feasibility

These checks can run alongside the identity work.

- [ ] **P0.3 — Gmail feasibility.** Record Google sign-in and Gmail consent as separate flows. Confirm mail scopes, test-user versus public access requirements, callback setup, revocation behavior, and any verification or assessment that gates rollout. Capture source links and mark each provider check as tested or pending.
- [ ] **P0.4 — Workers AI and budget.** Check the configured model and availability against the pilot limits. Validate a small structured output with synthetic input through a bounded call. Record token and CPU measurements where available, quota behavior, and failure handling.
- [ ] **P0.5 — Runtime budget.** Measure representative session lookup, token encryption, indexed lookup, and one bounded job on approved test resources. Record plan limits, risks, and what requires a cost decision. Keep unavailable measurements open.
