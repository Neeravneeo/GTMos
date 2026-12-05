# P5 — Scheduled dispatch and recovery

[Task index and PR checklist](README.md)

Start after P4 reply and suppression checks pass.

- [ ] **P5.1 — Durable schedule.** Add indexed due jobs, UTC timestamps with IANA timezones, bounded claims, leases, and attempt records. Require a new review for changes to approved timing or content. Hold ambiguous local times for user resolution.
- [ ] **P5.2 — Dispatch controls.** Reuse the send-now gate for scheduled sends. Enforce lease and revision checks, mailbox caps, predecessor outcomes, reply freshness, and global/workspace pause. Hold late backlog for explicit rescheduling.
- [ ] **P5.3 — Reconciliation.** Mark possible provider acceptance after timeouts as uncertain. Expose hold, cancel, pause, and reschedule states with reasons. Expired leases must never cause a blind resend.
- [ ] **P5.4 — Failure verification.** Test concurrent claims, stale revisions, late backlog, provider failures, replies and opt-outs before dispatch, and the in-flight reply race. Record measured scheduling results and blocked jobs separately.

**Handoff:** Provide queue state, pause, and reconciliation contracts. Antigravity independently verifies duplicate-prevention and uncertainty behavior.
