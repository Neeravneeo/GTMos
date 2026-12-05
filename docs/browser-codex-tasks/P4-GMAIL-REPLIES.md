# P4 — Connected Gmail, replies, and suppression

[Task index and PR checklist](README.md)

Start after the P3 review gate and Gmail test-account approval.

- [ ] **P4.1 — Mailbox consent and lifecycle.** Implement workspace-bound OAuth state, scoped consent, encrypted refresh-token storage, reconnect, and disconnect. Verify callback identity, revoked scopes, and token redaction.
- [ ] **P4.2 — Reviewed send-now.** Add a Gmail adapter and a shared dispatch gate that checks the exact approved version, connected sender, permission, suppression, and reply freshness. Test one approved send using an authorized test mailbox. Record provider acceptance separately from delivery.
- [ ] **P4.3 — Reply synchronization.** Pull bounded thread updates, persist provider IDs idempotently, and expose conversation and editable reply classification data. A known reply stops pending follow-ups.
- [ ] **P4.4 — Suppression and opt-out.** Apply opt-outs immediately in app state and check them before dispatch. Return a blocked state when reply freshness is unavailable. Verify revoked consent and unavailable providers fail safely.

**Gate:** Prove one real approved test email and one real reply in the approved environment. Leave public Gmail rollout pending until provider verification is confirmed. LinkedIn remains a manual workflow.
