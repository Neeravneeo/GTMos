# P3 — Campaign drafts, approval, and manual actions

[Task index and PR checklist](README.md)

Start after P1 permissions and the relevant P2 data contracts are stable.

- [ ] **P3.1 — Campaign and drafts.** Add campaign strategy snapshots, enrollments, and per-lead email and manual LinkedIn message steps with explicit timing. Preserve immutable message revisions and audit entries.
- [ ] **P3.2 — Review policy.** Enforce individual self-approval and company manager review at the API. Verify exact saved recipient, sender, content, links, and time. Reject placeholders and stale revisions, clear approval on edits, and return per-item results for bulk review.
- [ ] **P3.3 — Manual execution and baseline.** Support copy/preview, reminders, and explicit manual outcomes. Copying leaves send state unchanged. Record evidence for manual actions and start collecting active-time baseline samples for P6.

**Handoff:** Provide review queue, approval errors, and manual outcome contracts. Antigravity verifies manager policy, approval invalidation, and reload behavior before connected email.
