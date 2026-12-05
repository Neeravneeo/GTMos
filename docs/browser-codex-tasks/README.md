# Browser Codex backend tasks

Start with [P0](P0-FEASIBILITY.md) and [P1](P1-IDENTITY-WORKSPACE.md) on `p1/identity-workspace`. The first PR covers P0.1, P0.2, P1.1, and P1.2. P0.3 through P0.5 can run alongside that work. P1.3 is a follow-up PR.

Read the [work assignments](../WORK-ASSIGNMENTS.md), [implementation plan](../06-IMPLEMENTATION-PLAN.md), [technical requirements](../02-TRD.md), [backend schema](../05-BACKEND-SCHEMA.md), and [prototype setup](../../app/README.md). Check current `main` and open PRs before claiming a task. Use a branch from current `main` for each later slice.

| Phase | Tasks |
|---|---|
| [P0 — Identity and provider feasibility](P0-FEASIBILITY.md) | 5 |
| [P1 — Identity and workspace boundary](P1-IDENTITY-WORKSPACE.md) | 3 |
| [P2 — Leads, CSV import, and research](P2-LEADS-RESEARCH.md) | 4 |
| [P3 — Campaign drafts, approval, and manual actions](P3-DRAFTS-APPROVAL.md) | 3 |
| [P4 — Connected Gmail, replies, and suppression](P4-GMAIL-REPLIES.md) | 4 |
| [P5 — Scheduled dispatch and recovery](P5-SCHEDULED-DISPATCH.md) | 4 |
| [P6 — Pipeline and outcomes](P6-PIPELINE-OUTCOMES.md) | 3 |
| [P7 — Staging, recovery, and pilot release](P7-PILOT-RELEASE.md) | 4 |

Browser Codex owns the Worker API, D1 migrations, integrations, and release implementation. Desktop Codex owns React and frontend integration. Antigravity leads independent review and QA. Share API contracts before frontend wiring.

## Every PR

- Include task IDs, branch and commit, files touched, API examples or schema changes, checks run and their results, and remaining blockers.
- Run `npm run typecheck`, `npm test`, and `npm run build` in `app/`. Run `npm run test:e2e` for changes that affect a browser workflow, and add focused tests for the new backend behavior.
- Keep secrets and local D1 data out of Git. Update the implementation plan with evidence and remaining gates.
