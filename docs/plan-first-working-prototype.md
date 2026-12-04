---
title: First working GTM OS prototype
type: feature
ticket: ''
created: 2026-12-04
status: in-progress
baseline_revision: NO_VCS
route: full
route_source: auto
risk: medium
review: quick
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context:
  - 02-TRD.md
  - 04-UI-UX-BRIEF.md
---

<frozen-after-approval reason="User approved the implementation plan and explicitly requested building">

## Intent

**Problem:** The workspace contains planning documents but no runnable application. The founder needs a working first slice of the approved agency/services outreach workflow.

**Approach:** Build a Cloudflare-local React/TypeScript application and Worker/D1 API that lets a user explore an explicitly labeled local demo workspace, create leads, write message drafts, review exact content and dates, approve or revise them, and inspect a non-sending schedule. Prepare connection readiness states without inventing live Gmail or AI access.

**Success signal:** A browser can add a lead, save and approve its outreach, see it in the schedule after reload, and invalidate approval by editing the message. No email can be sent.

## Boundaries & Constraints

**Always:** Apply the ORYZO visual direction; show sender/recipient/channel/content/time before approval; persist through local D1; validate API mutations; scope every business record to a workspace; label synthetic data and local authentication; fail closed outside an explicitly enabled local demo; distinguish approval from sent status; preserve planning files. Keep real credentials out of logs and source.

**Never:** Send messages, scrape LinkedIn, provision paid resources, deploy publicly, claim successful Google OAuth or live inference without credentials, or present invented outcome metrics. Production OAuth and live model/provider measurements remain next-step gates, not fabricated completion.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|
| Local demo | Explicit local mode on localhost | Session and synthetic workspace available | Nonlocal or disabled demo returns unauthorized |
| Add lead | Valid name/company/email or LinkedIn URL | Persist lead in current workspace | Invalid data receives actionable validation error |
| Draft review | Saved content, recipient, channel and future date | Approval recorded and visible in schedule | Missing fields or past date rejected |
| Edit approved draft | Current revision and changed text/date | Approval cleared and removed from active approved schedule | Stale revisions return conflict |
| Workspace boundary | Another workspace's record ID | No record data disclosed or changed | Not found/forbidden |
| Provider unavailable | Gmail/AI not configured | Explain setup requirement, retain manual editing | Never fake generation, connection, or send success |

</frozen-after-approval>

## Code Map

- Existing `_bmad-output/gtm-os/` contains approved direction and explicit open launch gates.
- Existing `design/` contains source references; preserve originals.
- No existing source, package manifest, git repository, or applicable AGENTS.md found.
- New `app/` contains the runnable application, keeping BMad planning separate.

## Tasks & Acceptance

**Execution:**
- [ ] `app/package.json`, `app/vite.config.ts`, `app/wrangler.jsonc`, TypeScript configs — scaffold React/Worker project and scripts using documented Cloudflare setup.
- [ ] `app/migrations/`, `app/worker/` — create local D1 data, guarded demo identity, tenant-scoped API, revision-safe approvals and audit.
- [ ] `app/src/` — build overview, leads, message review, schedule, and connection readiness with warm-dark responsive UI.
- [ ] `app/tests/` — cover boundary/approval behavior and browser workflow; verify fresh local DB and reload persistence.
- [ ] `app/README.md` — explain local run commands, architecture, credentials needed, prototype boundaries, and next implementation steps.

**Acceptance Criteria:**
- Given a fresh local database, when the documented setup runs, then the app opens with clearly marked synthetic examples or a usable empty state.
- Given a user-created lead, when a message is reviewed and approved, then exact content, recipient, and date survive reload and appear in schedule.
- Given an approved message, when its text or date changes, then a new review is required and the old approval cannot authorize it.
- Given a remote/deployed host or disabled demo flag, when demo APIs are requested, then they fail closed.
- Given unavailable Gmail and AI credentials, when the user views connections, then neither appears connected and no action pretends to send or generate.
- Given desktop or narrow viewport, when users navigate, then readable controls and keyboard focus remain available.

## Implementation Notes

The user already approved the six-document implementation plan and then requested building. This plan records the first reversible local slice under that authorization. No new permission checkpoint is needed for local implementation. The workspace is not a Git repository; no baseline revision exists. Live Google OAuth and cloud AI measurements require account configuration and are explicitly not part of the local acceptance claim.

## Plan Change Log

## Review Triage Log

## Design Notes

Use a warm cream/walnut editorial application shell with task-first overview, concise readiness indicators, and an integrated review pane. Avoid a marketing landing page as the primary experience. Minimize dependencies where native controls suffice. An explicit local demo uses local-only configuration and loopback host checks; production does not inherit a mock login. Synthetic data is optional, labeled, and never mixed with real provider events.

## Verification

- `npm run typecheck` — TypeScript source and Worker contracts pass.
- `npm test` — meaningful approval/isolation tests pass.
- `npm run build` — frontend and Worker bundles produced.
- `npm run test:e2e` — local Worker/D1 browser workflow passes; screenshot captures desktop/mobile layouts.
- Inspect provider readiness and ensure no send API exists or is enabled.
