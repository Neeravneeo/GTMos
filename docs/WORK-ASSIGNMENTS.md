# GTM OS work assignments

Start from current `main`. Use the [implementation plan](06-IMPLEMENTATION-PLAN.md) for dependencies and release gates, the [repository instructions](../AGENTS.md) for shared conventions, and the [prototype setup](../app/README.md) to run the app.

| Agent | First assignment | Owns |
|---|---|---|
| **This Codex (desktop)** | Improve keyboard and narrow-screen usability in the existing lead and review flow. Define the loading, empty, sign-in, and access-denied states for the workspace UI. | Frontend implementation in `app/src/`, including workspace and invitations, lead import screens, review and schedule, provider connection screens, and outcome views. Use the [app flow](03-APP-FLOW.md) and [design direction](design/DESIGN.md). |
| **Other Codex (browser)** | Run the P0 identity feasibility check, document the session and membership contract, and implement the P1 workspace boundary. Capture Gmail and Workers AI feasibility as part of P0. | All non-frontend development, including the Worker and D1 migrations, API contracts, lead import and research, Gmail and AI integrations, dispatch safety, and staging and release implementation. |
| **Antigravity** | Review the current prototype and the two first PRs. Check the approval and edit-invalidation flow, keyboard and mobile behavior, and workspace isolation as soon as the auth branch is ready. | Primary reviewer and QA owner across frontend and backend. Review diffs, record findings and reproduction steps, rerun fixes, and assess release evidence. The implementation owner fixes findings. |

## First branches and checks

| Agent | Branch | Ready for handoff when |
|---|---|---|
| Desktop Codex | `p1/workspace-ui` | The first UI improvement passes keyboard and mobile checks. Workspace states are documented and ready for the browser Codex API contract. Wire live session handling after the contract merges. |
| Browser Codex | `p1/identity-workspace` | The PR documents session shape, permissions, and error responses. Tests show cross-workspace access is denied and the loopback demo still runs. Browser Codex owns `app/worker/index.ts`, `app/migrations/`, and backend tests. |
| Antigravity | Review both PR branches | Report actionable findings with severity, reproduction, and expected behavior. Record the commit and checks reviewed. Use a separate branch only when a review needs a reproducible test or a checked-in note. |

## Hand-offs and merge order

1. Browser Codex posts the API contract early. Desktop Codex reviews the fields and response states it needs for the UI. Antigravity checks the contract and both changes against the implementation plan.
2. Existing-workflow UI fixes can land independently. Merge the tenant boundary before wiring live workspace selection or persisting imports. Desktop Codex owns UI workflow test edits in `app/tests/workflow.spec.ts` and coordinates shared test changes with Browser Codex.
3. Complete manual review and approvals before connected Gmail. Verify replies and suppression before scheduled sending. Browser Codex prepares staging and release evidence. Antigravity reviews it with Desktop Codex and Browser Codex before pilot rollout.
4. Each implementation PR records the workstream, changed contracts, verification, and blockers. Each review records findings or the checks that passed. Use separate branches and synthetic data.

## Verification

Desktop Codex runs TypeScript, the build, and Playwright for frontend changes. Browser Codex runs TypeScript, API and adapter tests, and the Worker dry-run build. Antigravity independently verifies the integrated workflow and tracks unresolved findings. The approval, reload, and edit-invalidation workflow must pass before the integrated merge.
