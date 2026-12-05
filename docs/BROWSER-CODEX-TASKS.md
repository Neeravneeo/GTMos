# Browser Codex backend backlog

**Start here:** Read [work assignments](WORK-ASSIGNMENTS.md), [implementation plan](06-IMPLEMENTATION-PLAN.md), [technical requirements](02-TRD.md), [backend schema](05-BACKEND-SCHEMA.md), and [prototype setup](../app/README.md). Check current `main` and open PRs before claiming a task. The first branch is `p1/identity-workspace`. Each later slice gets its own branch from current `main`.

Browser Codex owns the Worker API, D1 migrations, integrations, and release implementation. Desktop Codex owns React and frontend integration. Antigravity leads independent review and QA. Share API contracts before frontend wiring.

## First PR — P0 identity feasibility and P1 workspace boundary

- [ ] **P0.1 — Confirm the baseline.** From `app/`, run `npm ci`, `npm run db:migrate`, `npm run typecheck`, `npm test`, and `npm run build`. Record the starting commit and any existing failures. Trace `/api/session`, workspace route middleware, and local-demo guard behavior in `app/worker/`.
- [ ] **P0.2 — Prove the identity runtime.** Spike the proposed Google sign-in and D1 session lookup with synthetic data. Verify the Worker runtime, session expiry and revocation, and an indexed membership lookup. Record package choices and evidence. If provider access is missing, separate the locally proven contract from the pending live login test.
- [ ] **P1.1 — Publish the frontend contract.** Specify session shape, workspace summary, membership roles, and error responses for anonymous, forbidden, expired, and stale states. Include example requests and responses in the PR so Desktop Codex can wire frontend states.
- [ ] **P1.2 — Enforce tenant isolation.** Add the smallest forward migration and enforce session and membership in the existing Worker boundary. Derive workspace authority server-side. Add tests for cross-workspace reads and writes, forged workspace IDs, missing and expired sessions, and preservation of the loopback demo. Rehearse the migration on both an empty database and a populated prototype database.
- [ ] **P1.3 — Add workspace lifecycle in a follow-up PR.** Implement create/list/select, timezone, company and individual modes, invite acceptance and expiry, role changes, and last-owner protection. Document which operations require an owner or admin and test each role at the API.

**First PR acceptance:** P0.1 through P1.2 have evidence, the API contract is usable by Desktop Codex, two synthetic workspaces are isolated, and the existing draft/approval flow still works. Send the PR to Antigravity for independent verification.

## P0 provider feasibility — can run alongside identity

- [ ] **P0.3 — Gmail feasibility.** Record Google sign-in and Gmail consent as separate flows. Confirm mail scopes, test-user versus public access requirements, callback setup, revocation behavior, and any verification or assessment that gates rollout. Capture source links and mark each provider check as tested or pending.
- [ ] **P0.4 — Workers AI and budget.** Check the configured model and availability against the pilot limits. Validate a small structured output with synthetic input through a bounded call. Record token and CPU measurements where available, quota behavior, and failure handling.
- [ ] **P0.5 — Runtime budget.** Measure representative session lookup, token encryption, indexed lookup, and one bounded job on approved test resources. Record plan limits, risks, and what requires a cost decision. Keep unavailable measurements open.

## P2 — Leads, CSV import, and source-backed research

Start workspace-backed work after P1. Pure parser tests and fixtures can start earlier.

- [ ] **P2.1 — Lead model and offer facts.** Extend workspace-scoped accounts, contacts, lead detail, offer facts, and campaign target criteria. Preserve records from the prototype. Define normalized identifiers and which fields can be edited.
- [ ] **P2.2 — CSV preview and import.** Define supported headers and limits. Return row-level validation and duplicate decisions in preview. Apply confirmed rows with consistent results on retry and clear per-row outcomes. Test malformed input, mixed valid/invalid rows, duplicates, concurrency, and workspace isolation.
- [ ] **P2.3 — Research source intake.** Save source URLs, retrieval status and timestamps, and evidence linked to extractable facts. Enforce public destinations and revalidate redirects. Bound request time and content size. Return partial results and explicit unknowns.
- [ ] **P2.4 — AI extraction.** Add a typed adapter after P0.4 passes. Validate outputs and require supporting evidence for any saved claim. Treat page text as untrusted input, reserve quotas before calls, and return understandable provider or quota errors.

**Handoff:** Give Desktop Codex the lead detail, import preview/apply, and research status contracts. Antigravity verifies deduplication, isolation, and unsupported claims stay unknown.

## P3 — Campaign drafts, approval, and manual actions

Start after P1 permissions and the relevant P2 data contracts are stable.

- [ ] **P3.1 — Campaign and drafts.** Add campaign strategy snapshots, enrollments, and per-lead email and manual LinkedIn message steps with explicit timing. Preserve immutable message revisions and audit entries.
- [ ] **P3.2 — Review policy.** Enforce individual self-approval and company manager review at the API. Verify exact saved recipient, sender, content, links, and time. Reject placeholders and stale revisions, clear approval on edits, and return per-item results for bulk review.
- [ ] **P3.3 — Manual execution and baseline.** Support copy/preview, reminders, and explicit manual outcomes. Copying leaves send state unchanged. Record evidence for manual actions and start collecting active-time baseline samples for P6.

**Handoff:** Provide review queue, approval errors, and manual outcome contracts. Antigravity verifies manager policy, approval invalidation, and reload behavior before connected email.

## P4 — Connected Gmail, replies, and suppression

Start after the P3 review gate and Gmail test-account approval.

- [ ] **P4.1 — Mailbox consent and lifecycle.** Implement workspace-bound OAuth state, scoped consent, encrypted refresh-token storage, reconnect, and disconnect. Verify callback identity, revoked scopes, and token redaction.
- [ ] **P4.2 — Reviewed send-now.** Add a Gmail adapter and a shared dispatch gate that checks the exact approved version, connected sender, permission, suppression, and reply freshness. Test one approved send using an authorized test mailbox. Record provider acceptance separately from delivery.
- [ ] **P4.3 — Reply synchronization.** Pull bounded thread updates, persist provider IDs idempotently, and expose conversation and editable reply classification data. A known reply stops pending follow-ups.
- [ ] **P4.4 — Suppression and opt-out.** Apply opt-outs immediately in app state and check them before dispatch. Return a blocked state when reply freshness is unavailable. Verify revoked consent and unavailable providers fail safely.

**Gate:** Prove one real approved test email and one real reply in the approved environment. Leave public Gmail rollout pending until provider verification is confirmed. LinkedIn remains a manual workflow.

## P5 — Scheduled dispatch and recovery

Start after P4 reply and suppression checks pass.

- [ ] **P5.1 — Durable schedule.** Add indexed due jobs, UTC timestamps with IANA timezones, bounded claims, leases, and attempt records. Require a new review for changes to approved timing or content. Hold ambiguous local times for user resolution.
- [ ] **P5.2 — Dispatch controls.** Reuse the send-now gate for scheduled sends. Enforce lease and revision checks, mailbox caps, predecessor outcomes, reply freshness, and global/workspace pause. Hold late backlog for explicit rescheduling.
- [ ] **P5.3 — Reconciliation.** Mark possible provider acceptance after timeouts as uncertain. Expose hold, cancel, pause, and reschedule states with reasons. Expired leases must never cause a blind resend.
- [ ] **P5.4 — Failure verification.** Test concurrent claims, stale revisions, late backlog, provider failures, replies and opt-outs before dispatch, and the in-flight reply race. Record measured scheduling results and blocked jobs separately.

**Handoff:** Provide queue state, pause, and reconciliation contracts. Antigravity independently verifies duplicate-prevention and uncertainty behavior.

## P6 — Pipeline and outcomes

Begin baseline work in P3 and wire connected outcomes after P5.

- [ ] **P6.1 — Pipeline and exports.** Add stage transitions, ownership, manual meetings/outcomes, job history, and workspace-scoped CSV export. Audit stage changes and omit credentials from exports.
- [ ] **P6.2 — Outcome metrics.** Calculate time saved from active-time baselines, qualified replies from human qualification evidence, and booked meetings from confirmed records. Report denominators and handle missing baselines, duplicate replies, reschedules, cancellations, and immature cohorts.
- [ ] **P6.3 — Dashboard API.** Expose pending work, usage, outcomes, and reason codes. Provide empty and incomplete states. Test workspace filtering and keep manual, provider-accepted, and verified outcomes distinguishable.

## P7 — Staging, recovery, and pilot release

- [ ] **P7.1 — Isolated staging.** Prepare separate Worker/D1 bindings, secrets, callback URLs, and limits. Apply migrations and smoke-test sign-in, tenant isolation, review, suppression, and dispatch pause using synthetic records and authorized test mailboxes.
- [ ] **P7.2 — Operability and rollback.** Add the operational logs and alerts called for in the implementation plan. Rehearse D1 restore in a separate database, code rollback, send pause, mailbox revocation, and quota exhaustion. Document the forward-fix path for schema changes.
- [ ] **P7.3 — Release evidence.** Record the exact commit, migration results, permission tests, send and reply evidence, concurrency tests, recovery rehearsal, and remaining gates. Have Antigravity review the evidence and Desktop Codex confirm the integrated workflow.
- [ ] **P7.4 — Pilot rollout.** Deploy and enable sending only after the pilot cohort, spend, provider access, and release gates are approved. Start with the agreed cohort and pause dispatch if safety checks fail.

## Every PR

- Include task IDs, branch and commit, files touched, API examples or schema changes, checks run and their results, and remaining blockers.
- Run `npm run typecheck`, `npm test`, and `npm run build` in `app/`. Run `npm run test:e2e` for changes that affect a browser workflow, and add focused tests for the new backend behavior.
- Keep secrets and local D1 data out of Git. Update the implementation plan with evidence and remaining gates.
