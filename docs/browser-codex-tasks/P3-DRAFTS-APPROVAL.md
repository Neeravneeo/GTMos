# P3 — Campaign drafts, approval, and manual actions

[Task index and PR checklist](README.md)

Start after P1 permissions and the relevant P2 data contracts are stable.

- [ ] **P3.1 — Campaign and drafts.** Add campaign strategy snapshots, enrollments, and per-lead email and manual LinkedIn message steps with explicit timing. Preserve immutable message revisions and audit entries.
- [ ] **P3.2 — Review policy.** Enforce individual self-approval and company manager review at the API. Verify exact saved recipient, sender, content, links, and time. Reject placeholders and stale revisions, clear approval on edits, and return per-item results for bulk review.
- [ ] **P3.3 — Manual execution and baseline.** Support copy/preview, reminders, and explicit manual outcomes. Copying leaves send state unchanged. Record evidence for manual actions and start collecting active-time baseline samples for P6.

**Handoff:** Provide review queue, approval errors, and manual outcome contracts. Antigravity verifies manager policy, approval invalidation, and reload behavior before connected email.

### Campaign API

Within an authorized workspace, POST `campaigns` with a name and goal. The response includes the campaign ID, owner, and an immutable snapshot of the most recent confirmed workspace facts, including targeting criteria. A workspace without confirmed facts starts with an empty snapshot. GET `campaigns` lists the snapshots.

POST `campaigns/{id}/enrollments` with a lead_id from the same workspace. Repeating the request returns the existing enrollment. GET that collection to list enrollments. Create a step with the existing POST `messages` contract plus enrollment_id and positive step_no. Email and manual LinkedIn steps retain their UTC, local time and IANA timezone. Duplicate step numbers and mismatched leads return 409. PUT a revision using the existing draft contract. The enrollment and step number persist across revisions. Campaign, enrollment and draft writes create audit_events in the same transaction.

### Authenticated approval

GET `messages/{id}/review` returns the current revision, SHA-256 hash, and exact saved snapshot. Render that snapshot and POST the observed revision and hash to `messages/{id}/approve`. A stale revision or hash returns 409. Individual owners can approve their own drafts. Company administrators and owners can review another author's work. A manager can review another author's draft in a campaign the manager owns. Drafts with unknown authorship need a newly authored revision. Editing the draft or revoking the approver's membership invalidates approval. The loopback demo retains its revision-only approval flow.

POST `reviews/bulk` with up to 25 items containing id, revision and hash. Each result has its own status and reason code. An approved item is ready for downstream checks. Approval itself sends no mail.
