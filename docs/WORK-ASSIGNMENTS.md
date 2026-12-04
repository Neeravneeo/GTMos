# GTM OS work assignments

Use this handoff with the [implementation plan](06-IMPLEMENTATION-PLAN.md), [repository instructions](../AGENTS.md), and [prototype setup](../app/README.md). Each agent can start its first slice from current `main`.

| Agent | Start here | Owns after the first slice |
|---|---|---|
| **This Codex (desktop)** | **P0/P1 — Identity and workspace boundary.** Check session lookup against local Workers/D1. Propose the smallest session and membership contract, including how authentication failures differ from workspace access failures. | Worker entry point and workspace middleware, migration numbering, tenant isolation, P5 dispatch safety, and P7 integration and release. |
| **Other Codex (browser)** | **P0/P2 — Provider feasibility and lead import.** Record Gmail test-user consent and verification requirements and the Workers AI feasibility questions. Define CSV preview and import validation, duplicate handling, and test fixtures using synthetic contacts. | P2 lead import and research backend, then P4 Gmail consent, token handling, replies, and suppression. Hand off route wiring and migration requests to desktop Codex. |
| **Antigravity** | **P1/P3 — UI and interaction.** Audit the existing prototype against the [app flow](03-APP-FLOW.md) and [design direction](design/DESIGN.md). Start with a keyboard and narrow-screen improvement on the existing workflow. Sketch sign-in and workspace states while the contract is reviewed. | React screens and styles, UI for invitations and lead import, P3 review and manual workflows, and P6 pipeline and outcome views. |

## First pull requests

| Agent | Branch | Ready for review when |
|---|---|---|
| Desktop Codex | `p1/identity-workspace` | The session and workspace contract is documented. Once the auth approach is verified, show that a user cannot access another workspace and the loopback demo still runs. Own `app/worker/index.ts` and allocate new migration numbers. |
| Browser Codex | `p0/provider-and-import` | Provider requirements and unresolved decisions are recorded with sources. CSV import rules have a small test or fixtures for bad input and duplicate rows. Keep early code in a service module and colocated tests. Persist imports after the tenant boundary merges. |
| Antigravity | `p1/workspace-ui` | One existing interaction improves with keyboard and mobile proof. Sign-in, empty, denied, and loading states are specified. Wire live session and workspace selection after the contract merges. Own `app/src/` and coordinate edits to `app/tests/workflow.spec.ts` with desktop Codex. |

## Hand-offs and merge order

1. Desktop Codex posts the session and workspace contract in its pull request. Browser Codex posts proposed import and provider interfaces there or links its own pull request. Antigravity uses those contracts for UI states and flags missing fields before the frontend is wired.
2. The feasibility notes, standalone validation tests, and existing UI improvements can land independently. Merge the tenant boundary before workspace-backed imports, live workspace UI, or Gmail integration. Desktop Codex coordinates any shared Worker, D1, or release configuration edits.
3. Complete manual review and approvals before connected Gmail. Merge verified Gmail replies and suppression before scheduled sending. Desktop Codex runs the integrated workflow and records remaining gates in the implementation plan.
4. In each pull request, record the workstream, files touched, contract changes, verification results, and any dependency still open. Use synthetic data. Start work on separate branches and avoid editing a shared file while its owner has an open change.

## Verification

Desktop Codex runs TypeScript, API tests, and the Worker dry-run build on integration. Browser Codex runs the relevant validation, adapter, and API tests. Antigravity runs Playwright and records keyboard and responsive checks. Require the existing approval, reload, and edit-invalidation workflow to pass before the first integrated merge.
