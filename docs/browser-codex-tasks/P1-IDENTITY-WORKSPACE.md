# P1 — Identity and workspace boundary

[Task index and PR checklist](README.md)

Start P1.1 and P1.2 after the identity feasibility check. Use a follow-up PR for P1.3.

- [ ] **P1.1 — Publish the frontend contract.** Specify session shape, workspace summary, membership roles, and error responses for anonymous, forbidden, expired, and stale states. Include example requests and responses in the PR so Desktop Codex can wire frontend states.
- [ ] **P1.2 — Enforce tenant isolation.** Add the smallest forward migration and enforce session and membership in the existing Worker boundary. Derive workspace authority server-side. Add tests for cross-workspace reads and writes, forged workspace IDs, missing and expired sessions, and preservation of the loopback demo. Rehearse the migration on both an empty database and a populated prototype database.
- [ ] **P1.3 — Add workspace lifecycle in a follow-up PR.** Implement create/list/select, timezone, company and individual modes, invite acceptance and expiry, role changes, and last-owner protection. Document which operations require an owner or admin and test each role at the API.

**First PR acceptance:** P0.1 through P1.2 have evidence, the API contract is usable by Desktop Codex, two synthetic workspaces are isolated, and the existing draft/approval flow still works. Send the PR to Antigravity for independent verification.
