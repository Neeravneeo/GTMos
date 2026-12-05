---
title: GTM OS — Implementation Plan
status: active
created: 2026-12-04
updated: 2026-12-05
sources:
  - 01-PRD.md
  - 02-TRD.md
  - 03-APP-FLOW.md
  - 04-UI-UX-BRIEF.md
  - 05-BACKEND-SCHEMA.md
---

# GTM OS — Implementation Plan

Build one complete reviewed outreach workflow, then expand it. Gmail is the confirmed email channel. Staffing, pilot size, and launch date are open.

## Current baseline

The [local prototype](../app/README.md) supports manual lead creation, outreach drafts, immutable message revisions, approval, and a reloadable schedule preview. Saving an edit invalidates approval. The React UI is in `app/src/`, the Hono API is in `app/worker/`, and the D1 schema starts at `app/migrations/0001_initial.sql`. The prototype uses a synthetic owner and workspace on loopback. Real sign-in, source-backed research, Gmail, and dispatch are pending.

## Implementation handoff

Pick up one slice per branch from current `main`. Keep a single active owner for the Worker entry point, migration numbering, and the React shell while those files are changing. An agent can implement an adapter or test in parallel against a reviewed contract, then integrate after the current owner merges the shared-file change.

| Slice | Work and files | Depends on | Merge evidence |
|---|---|---|---|
| P0 Provider feasibility | Probe Workers/D1 session reads, Gmail test-account consent, and bounded AI output using synthetic data. Record limits and open decisions here. | Prototype | Reproducible results and explicit gates for auth, Gmail, AI, and spend. |
| P1 Identity and tenant isolation | Extend `app/migrations/` and bind real session and membership checks at the existing Worker workspace boundary. Add workspace and invite UI. | P0 identity decision | Two-workspace access tests, invitation expiry, role checks, and preserved local demo. |
| P2 Lead import and research | Extend the lead API and UI with previewed CSV import, deduplication, offer facts, and source-backed research. Integrate the bounded AI adapter after its feasibility check. | P1 for user data, P0 AI decision | Idempotent imports, blocked private URLs and redirects, visible unknowns, and quota failure tests. |
| P3 Review and manual pilot | Extend message revisions, campaign enrollments, approver roles, manual email, and manual LinkedIn tasks. Start outcome baselines here. | P1 and P2 contracts | Two-role review, edit invalidation, audited manual outcomes, and keyboard workflow. |
| P4 Gmail send and reply loop | Add scoped OAuth, encrypted tokens, reviewed test send, bounded reply sync, and suppression. | P3 and Gmail pilot approval | A test mailbox accepts one approved send, a real reply is recorded, and follow-ups are blocked. |
| P5 Scheduled sending | Add durable due jobs, revision checks, leases, send limits, uncertain-send reconciliation, and pause controls. | P4 | Concurrent claims yield one dispatch, uncertain sends hold, and replies or opt-outs prevent later sends. |
| P6 Outcomes and polish | Build pipeline, CSV export, time saved, qualifying replies, booked meetings, and ORYZO accessibility review. | P3 for baseline, P5 for connected outcomes | Cohort and workspace isolation, auditable outcomes, keyboard and mobile checks. |
| P7 Pilot release | Bind isolated staging and production resources, rehearse deployment, backup, restore, rollback, and pause. | P0–P6 release evidence | Tested restore and pause, reviewed privacy and provider gates, agreed cohort and spend. |

The [P1 identity API contract](P1-IDENTITY-API.md) records the synthetic session and workspace membership checks. Local D1 tests cover two-workspace isolation, revoked memberships, viewer write denial, and fail-closed behavior without a session resolver. The bundled Worker verified Better Auth cookie reads and expiry through Drizzle and local D1. API tests verified revocation and stale membership. The migration rehearsal retained an existing lead and confirmed indexed membership lookup. Initiation, callback and logout passed a synthetic Google exchange. Live Google consent, Worker CPU measurements, invitations, and membership administration remain open.

### P1 frontend handoff

The `p1/workspace-ui` slice improves the existing Leads and Review workflow. Keyboard focus follows the Add lead action, the saved lead, the draft editor, and the exact saved review. The mobile navigation closes on Escape and returns focus to its toggle. Verification passed for typecheck, six API tests, the Worker dry-run build, and Playwright through approval, reload, and revision invalidation, including keyboard navigation at 390px.

Once the session contract is available, wire four distinct workspace states. Show a loading status while session or membership is being checked. Show workspace creation when a signed-in user has no workspaces. Send a signed-out user to sign-in with a safe return path. On access denied, clear the previous workspace data and offer the workspace chooser. Live sign-in and membership checks remain gated on the Browser Codex API contract.

## Release sequence

1. Merge verified work to GitHub. From a fresh install in `app/`, run typecheck, API tests, the Worker dry-run build, and the Playwright workflow.
2. Once real auth works, set up an isolated Cloudflare staging Worker and D1 database. Set staging secrets and OAuth callback URLs outside Git. Apply migrations to staging, deploy, and smoke-test sign-in, tenant isolation, approval, and blocked sending with test accounts.
3. Rehearse D1 restore in a separate database and the application rollback on staging. Record the deployment version, migration result, and test evidence. Keep send controls off while validating release prerequisites.
4. After the pilot scope, provider access, and budget are approved, promote the verified configuration and build to production. Check auth and suppressed dispatch first, then enable the smallest approved pilot cohort and monitor the queue. On a failed gate, pause dispatch, reconcile uncertain attempts, and roll back code or apply a forward database fix as appropriate.

## Read order and decision authority

1. [PRD](01-PRD.md): users, scope, invariants, proposed measures.
2. [TRD](02-TRD.md): stack, connectors, dispatch protocol, cost limits.
3. [App Flow](03-APP-FLOW.md): screen states and user actions.
4. [UI/UX Brief](04-UI-UX-BRIEF.md): ORYZO adaptation and components.
5. [Backend Schema](05-BACKEND-SCHEMA.md): ownership, constraints, and state.
6. This plan: build order and release evidence.

User-confirmed requirements outrank proposals. A coding agent must raise material scope or cost conflicts rather than silently enabling paid services or replacing connected workflows with manual-only features. Original vision material in `sources/` is historical input, not a second competing specification.

## Phase 0 — Resolve feasibility before promising automation
[P0.5 runtime measurements](browser-codex-tasks/P0-FEASIBILITY.md#p05-local-runtime-measurements) cover the four local probes. Deployed CPU and quota evidence requires an approved test account.
The [P0.4 model and budget check](browser-codex-tasks/P0-FEASIBILITY.md#p04-workers-ai-feasibility) records the supported JSON Mode probe, its output cap, and the pending test-account measurement.

The [P0.3 feasibility record](browser-codex-tasks/P0-FEASIBILITY.md#p03-evidence-and-pilot-gates) confirms method-level Gmail scope support and records the outstanding test-mailbox consent, revocation, and cohort checks.

**Deliverables:** Use Gmail and the confirmed agency/services pilot audience. Create a minimal Workers/D1/auth prototype with synthetic data. Measure actual CPU cost of login/session checks, token encryption, one indexed query, and one small scheduled job. Confirm available Workers AI models and structured-output quality. Determine Gmail OAuth verification and assessment requirements for the intended deployment.

**Acceptance:** A working test login, database round trip, budget-limited AI response, and provider feasibility record. Document what works for test users versus public customers. Verify that free-plan CPU and quota limits fit the pilot; if they do not, reduce bounded work or return a cost decision to the founder. Do not silently upgrade.

**Gate:** Gmail and the manual LinkedIn pilot boundary are accepted; verify Gmail access requirements. The engineering spike settles exact package versions. Baseline time saved, qualified replies, and booked meetings; set numerical targets and participant count before committing a delivery date.

### First pilot workflow

Use an agency or service provider's own business-development campaign as the acceptance scenario:

1. Record one real service offer and verified proof, with unknowns left explicit.
2. Define a buyer segment and prospect geography from that provider's actual market.
3. Import a small authorized prospect list and research company fit.
4. Prepare recipient-specific Gmail outreach and LinkedIn manual actions.
5. Review all copy, recipients, sender identities, and dates under the company's approval policy.
6. Run manual actions first; enable scheduled Gmail only after connection and reply-awareness gates pass.
7. Record replies, qualification reasons, and mutually accepted discovery calls.
8. Compare active work time against baseline and report all three outcomes with cohort denominators.

Suggested recruitment approach: begin with one accessible service subsegment, then repeat with a second before broadening. The number of customers, their identities, deadlines, and geographic targets are not assumed. No outreach or recruitment message is sent as part of document planning.

## Phase 1 — Isolated workspace with a usable shell
P1.3 implements create, list and select, invitation acceptance, role changes and last-owner protection. See the [workspace lifecycle API](P1-IDENTITY-API.md#workspace-lifecycle). Local D1 integration tests exercised all five roles and the populated prototype migration.

**Build:** Initialize TypeScript/React/Vite frontend and Hono API, lock dependencies, configure one Cloudflare deployment tool, create separate local/test resources, and define environment secrets. Add auth migrations, company/individual workspaces, membership, timezone, invitations, and role enforcement. Implement ORYZO tokens and shared form/table/dialog components.

**Deliverable:** A user can sign in, create a workspace, invite an authorized colleague, and switch between workspaces safely. Individual onboarding offers business/freelance/job-search goals. Seed data is clearly marked and never treated as live prospects.

**Acceptance tests:** Tenant A cannot access tenant B by guessing IDs, modifying URLs, switching exports, or calling APIs directly. Last-owner removal fails. Expired invitation fails. Keyboard access and narrow-screen layouts work. Authentication token never appears in logs or frontend storage.

## Phase 2 — Leads and source-backed research
P2.1 adds [lead detail and offer facts](browser-codex-tasks/P2-LEADS-RESEARCH.md#lead-detail-and-offer-facts), including populated migration rehearsal, profile edits, sourced proof and stale-version checks.
P2.2 adds the [CSV preview and apply API](browser-codex-tasks/P2-LEADS-RESEARCH.md#csv-api). Ephemeral D1 tests cover malformed and mixed CSV, simultaneous confirmation, competing previews and cross-workspace access.

**Build:** Editable offer facts, account/contact tables, manual entry, bounded CSV preview/import, lead detail, campaign target criteria, and research from user-provided public URLs. Add safe outbound fetch validation, source cards, partial results, unknown fields, and quota reservations. Implement typed AI adapter and bounded extraction calls.

**Deliverable:** An operator imports a small lead list, corrects duplicates, researches an account, and saves supported facts. The individual workflow accepts an employer or freelance prospect without a separate data model.

**Acceptance tests:** Invalid CSV cannot corrupt contacts; duplicates are resolved visibly; SSRF/private destinations and malicious redirects are blocked; prompt injection cannot trigger tools or alter guardrails; empty evidence does not produce fake facts; budget exhaustion produces an actionable state.

## Phase 3 — Drafting, approval, and manual outreach

**Build:** Strategy snapshot, campaign enrollments, immutable message versions, explicit per-lead dates, review queue, role-based approval, rejection reasons, and audit trail. Add LinkedIn copy/open/reminder/manual-outcome flow. Add manual email preview/copy flow. No provider automation yet.

**Deliverable:** A company member drafts a sequence, a permitted approver reviews all recipient-specific messages, and the user performs approved manual actions. An individual self-approves the same workflow.

**Acceptance tests:** Editing sender, recipient, body, link, or date invalidates approval. Unreviewed placeholders block approval. Manager-review policy cannot be bypassed by member API calls. Bulk review reports per-item failures. Copying does not mark sent. A report of externally edited text is labeled manual and never represented as identical to the approved message.

**Pilot milestone A:** The zero-subscription manual workflow is usable. It is an interim milestone, not completion of the requested automatic email workflow.

## Phase 4 — Connected email and trustworthy reply awareness

**Build:** Separate Gmail OAuth consent, encrypted refresh-token storage, reconnect/disconnect flows, provider adapter, bounded thread synchronization, conversation UI, editable reply classifications, suppression, and opt-out tokens. Add reviewed send-now using the final dispatch gate. Use test recipients before real campaigns.

**Deliverable:** A permitted test user sends one approved message from their connected mailbox, sees a real reply, and observes pending follow-ups stop. Provider-accepted status is distinct from delivery. LinkedIn remains manual and does not appear as a fake synchronized inbox.

**Acceptance tests:** Revoked scopes pause work; wrong workspace callback mapping fails; repeated incoming message processing is idempotent; opt-out is immediate within app state; provider failure shows correct recovery; latest-reply checks fail closed. Logs redact tokens and message bodies.

**Gate:** Provider access must be appropriate for the actual pilot. Public deployment remains blocked if required verification is incomplete. If cost conflicts with zero spend, pause connected public rollout and present options; do not treat an internal/test exception as permission for public use.

## Phase 5 — Safe scheduled email and follow-ups

**Build:** Due-job index, minute-level scheduler, bounded claims, mailbox caps, predecessor checks, fresh reply checks, attempts, leases, reconciliation UI, and pause/cancel/reschedule. Enable automatic execution only for already reviewed versions. AI suggestions go back through Phase 3 review.

**Deliverable:** A user picks each lead's initial and follow-up dates; approved emails run automatically when eligible. Manual actions become due reminders. Users can inspect all pending work and why an item is blocked.

**Acceptance tests:** Two scheduler invocations do not submit the same job twice; a timeout after possible provider acceptance becomes uncertain; lease expiry does not blindly resend; a reply/opt-out known before dispatch blocks it; late backlog requires rescheduling; daylight-saving ambiguity requires user resolution; failed predecessor holds later steps. Demonstrate the unavoidable reply-versus-in-flight-send race and show honest UI status.

**Pilot milestone B:** Full email review/schedule/reply loop works for the approved pilot deployment. Schedule timing is measured against the proposed PRD bands, with blocked jobs reported separately.

## Phase 6 — Pipeline, outcomes, and product polish

**Build:** Canonical stages with goal-appropriate labels, ownership, manual meetings/outcomes, dashboard of actionable work, CSV export, usage dashboard, and job status history. Add no payments or additional channels.

Implement all three confirmed outcome measures: baseline samples and active task timing for time saved; rubric-based human qualification for replies; evidence-backed meeting records. Start baseline collection during the manual pilot, before later automation changes the workflow. Test missing baselines, negative savings, duplicate replies, cross-channel contacts, reschedules, cancellations, and immature cohorts.

**Deliverable:** Company and individual users can explain what was sent, who approved it, what happened, and what needs attention. Data exports preserve provenance and do not include credentials.

**Acceptance tests:** Workspace filters apply to analytics and exports; stage changes are audited; no invented open/reply/delivery data; all empty/loading/error states are usable; contrast, keyboard, zoom, and mobile checks pass on overview, lead detail, review, and schedule.

## Phase 7 — Pilot release and recovery proof
The [local D1 restore rehearsal](browser-codex-tasks/P7-PILOT-RELEASE.md#local-d1-restore-rehearsal) passed for migration history, an approved revision, audit records, foreign keys and post-restore writes. Staging recovery remains open.

**Build:** Separate production bindings, secrets, redirect URLs, resource caps, operational logs, error alerts, migration rehearsal, backup/export, restore procedure, and kill switch. Provision no billable resource without an explicit cost decision. Default all real sending off until the pilot checklist passes.

**Acceptance:** Restore synthetic data in a separate environment; pause all sends immediately; roll back application code without losing data; document that code rollback does not reverse schema changes. Use backward-compatible migrations and forward fixes for data changes. Rehearse mailbox revocation and account quota exhaustion.

**Release evidence:** All three confirmed outcome measures and the founder-selected cohort, permission tests, send/reply tests, duplicate/uncertain-send tests, quota checks, design acceptance, provider authorization, and applicable outreach/privacy review. No asserted legal compliance based solely on an opt-out checkbox.

**Pilot operation:** Start with a small agreed cohort and test recipients, inspect failures daily, review draft quality and outcomes weekly, and expand only after the control gates hold. Do not promise the original 1,000 leads/hour or 25–50 meetings/month.

## Dependency map

```mermaid
flowchart LR
  P0[Feasibility] --> P1[Identity and workspace]
  P1 --> P2[Leads and research]
  P2 --> P3[Drafting and approval]
  P3 --> A[Manual pilot]
  P3 --> P4[Connected email and replies]
  P4 --> P5[Scheduled automation]
  P5 --> P6[Pipeline and polish]
  P6 --> P7[Pilot release]
```

Reply awareness precedes unattended follow-ups. Approval and tenant isolation precede any send integration. Future Slack/Teams integration cannot be used as a reason to delay proving this loop.

## Coverage and definition of done

| Requirement | Implemented in | Required proof |
|---|---|---|
| Company and individual modes | Phase 1, 6 | Both end-to-end journeys pass |
| Source-backed preparation | Phase 2 | Unknowns and citations survive drafting |
| Human approval | Phase 3 | No send path bypasses approval |
| Per-lead timing | Phase 3, 5 | Timezone and schedule revisions tested |
| Email and LinkedIn | Phase 3, 4 | Real email test plus honest manual LinkedIn task |
| Manual and automated follow-ups | Phase 3, 5 | Both modes work and stay distinguishable |
| Configurable company approvals | Phase 1, 3 | Self-approval and manager-review scenarios |
| Free-first Cloudflare operation | Phase 0, 7 | Measured limits, quotas, no automatic charges |
| ORYZO design direction | Phase 1, 6 | Founder reviews main screens; accessibility verified |

Done means the approved pilot scope works with evidence, not merely that pages render. Remaining public-provider gates are reported as blockers rather than labeled complete.

## Later roadmap and open questions

### GTM engineer tool research and product implications

Research checked 2026-12-04. These are examples documented by vendors, not a representative survey of every GTM engineer. Product feature availability does not establish free-plan access. No listed vendor is a required subscription for GTM OS.

| System engineers build | Documented tool examples | Current GTM OS coverage | Recommendation, not newly approved scope |
|---|---|---|---|
| Target-account and contact preparation | Clay research workflows; Apollo enrichment | ICP inputs, CSV/manual leads, evidence, deduplication | Add data connectors only after accuracy, access, and cost validation |
| Qualification and prioritization | Clay scoring and routing | Editable campaign strategy and human reply qualification | Next candidate: explainable prospect-fit score, missing-data flags, versioned criteria; do not confuse prospect fit with qualified reply |
| Personalized outreach sequences | HubSpot sequences; Apollo workflow actions | Gmail drafts, review, dates, follow-ups, LinkedIn tasks | Already core; prioritize reliable operation over more channels |
| Trigger and routing automation | n8n intake/routing templates; Clay workflows | Bounded built-in workflows and owner assignment | Start with reusable templates; defer a general visual workflow builder |
| CRM hygiene and pipeline updates | Apollo data refresh; HubSpot prospecting | Local dedupe, activity, stages, outcomes | Add external CRM sync only after conflict ownership is defined |
| Inbound lead handling | n8n form/email qualification and routing | Replies to existing outreach, not general inbound capture | Later: inbound form webhook, fit checks, ownership routing, response-time reporting |
| Signal-driven outreach | Clay workflows using account changes | On-demand source-backed research | Later: authorized signals with expiry and source evidence; no unverified intent claims |
| Measurement and iteration | GTM engineering practice includes operational feedback and reporting | All three confirmed outcomes plus quality checks | Compare small, measurable workflow improvements before scaling |

Evidence:

- Clay describes research, scoring, routing, and personalized outbound as GTM engineering workflows. [GTM engineering guide](https://www.clay.com/guides/gtm-engineering).
- Apollo documents enrichment as adding or refreshing contact/company fields, with plan and credit dependencies. [Enrichment overview](https://knowledge.apollo.io/hc/en-us/articles/33699917233293-Enrichment-Overview).
- Apollo workflows connect enrichment, sequence enrollment, tasks, and record updates. [Workflow creation](https://knowledge.apollo.io/hc/en-us/articles/4413804036109-Create-and-Launch-Workflow).
- HubSpot sequences combine timed emails and tasks, with unenrollment after replies or bookings; the documented feature requires qualifying paid subscriptions. [Sequences](https://knowledge.hubspot.com/sequences/create-and-edit-sequences).
- n8n's published template illustrates inbound qualification and routing between HubSpot and Gmail. This is a template example, not evidence of universal adoption. [Inbound workflow](https://n8n.io/workflows/21041-qualify-and-route-inbound-leads-with-hubspot-and-gmail/).
- Clay documents event-driven account workflows and signal-based outbound. [Clay Workflows](https://www.clay.com/blog/workflows-generally-available).

Product inference: GTM OS should provide reusable, inspectable revenue workflows with a human approval boundary. The main gaps beyond the present pilot are prospect scoring, inbound capture/routing, external data/CRM connectors, and signal monitoring. Keep these as prioritized candidates; do not add them silently to the initial build or replace the chosen Cloudflare stack with multiple paid platforms.

After pilot evidence: Outlook, Slack and Teams with separate internal/external contexts, richer discovery sources, agency supervision, calendar integration, CRM sync, and advanced analytics. Each addition needs its own provider-access and cost decision. Call coaching, vector memory, and marketplace remain separate future capabilities.

Gmail and all three pilot outcomes are confirmed. Before pilot grading, establish baseline values and numerical targets. Before scheduling delivery, resolve staff, cohort size, and date. Before public launch, resolve verification expenses and outreach markets. These open questions do not prevent reviewing the six drafts now.

P3.1 adds campaign snapshots, enrollments, step numbers, and draft audit events in migration 0008. See the campaign API in the P3 task file. Local verification covers duplicate enrollment and step handling, missing enrollment rejection, immutable message history, and revision audit entries. Review policy and connected dispatch remain downstream gates.

P3.2 binds authenticated review to the saved draft and timing hash and records the approver and policy version. Local API coverage exercises individual and company rules, mixed bulk decisions, edits and membership revocation. See the P3 task document for the review response and request contract.
