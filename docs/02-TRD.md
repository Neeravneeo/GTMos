---
title: GTM OS — Technical Requirements Document
status: draft
created: 2026-12-04
sources:
  - 01-PRD.md
---

# GTM OS — Technical Requirements Document

The [PRD](01-PRD.md) owns product scope and invariants. This document defines a proposed implementation, selected under the user's delegated stack choice. Gmail is confirmed; launch feasibility gates remain explicit.

## Stack and decisions

The confirmed initial customer segment is B2B agencies and service businesses. Represent the service offer, buyer problem, scope, proof links, target criteria, geography, exclusions, and desired call-to-action in versioned workspace facts and campaign strategy. Use a shared schema and validation; do not hard-code a single service industry or assume US targeting. The pilot uses Gmail and manual LinkedIn tasks with the same approval boundary.

| Layer | Choice | Reason |
|---|---|---|
| Language | TypeScript throughout | Shared API schemas and fewer runtime boundaries |
| Frontend | React, Vite, React Router | Static application with no server-rendering requirement for private dashboards |
| UI | Tailwind CSS, accessible Radix primitives, Lucide icons | Implement ORYZO tokens while retaining keyboard-friendly controls |
| Forms/data | React Hook Form, Zod, TanStack Query | Validated mutations and visible pending/conflict states |
| API | Hono on Cloudflare Workers | Small edge API with typed request validation |
| Hosting | Workers Static Assets plus API Worker | Cloudflare-hosted application and same-origin API |
| Database | Cloudflare D1, Drizzle ORM and SQL migrations | Managed SQLite-compatible storage; explicit tenant scoping |
| Authentication | Better Auth with Google OIDC and Drizzle adapter | Existing identity provider, database sessions, no password-reset mail service for pilot |
| Scheduling | One minute-level Cron Trigger with D1 due-job table | Simple durable pilot scheduler; bounded work per invocation |
| AI | Workers AI binding behind provider adapter | Free allocation, bounded prompts, replaceable models |
| Initial models | `@cf/meta/llama-3.1-8b-instruct-fp8-fast`; optional `@cf/meta/llama-3.3-70b-instruct-fp8-fast` within budget | Smaller model for extraction/classification; larger draft model only if evaluation justifies quota use |
| Email | Gmail OAuth/API adapter (confirmed) | User's existing mailbox; separate consent from app login |
| LinkedIn | Manual task adapter | No assumption of privileged messaging API access |
| Verification | Vitest, Worker integration tests, Playwright | Exercise state transitions, authorization, and user flows |

Pin stable compatible package versions during the feasibility spike; do not copy unverified latest-version snippets into production. Confirm Better Auth/D1 and Workers CPU compatibility early. Use documented Cloudflare CLI setup for the chosen project; keep one deployment configuration, not competing CLI configs.

Drizzle documents D1 support; Better Auth documents its SQLite-capable Drizzle adapter. This pairing still needs a runtime spike, especially session handling and concurrent writes. [Drizzle D1](https://orm.drizzle.team/docs/connect-cloudflare-d1), [Better Auth adapter](https://www.better-auth.com/docs/adapters/drizzle).

## Free-tier envelope

Verified documentation on 2026-12-04; recheck before provisioning. These are account allocations, not entitlements for each workspace.

| Service | Current documented free allowance | Product response |
|---|---|---|
| Workers | 100,000 requests/day; 10 ms CPU/invocation; static asset requests free | Keep handlers lean, profile parsing/authentication, cap job batches |
| D1 | 5 million rows read/day; 100,000 rows written/day; 5 GB aggregate storage | Use tenant-first indexes and quotas; per-database limits also apply |
| Workers AI | 10,000 neurons/day; some models require paid access | Use only free-eligible models; reserve usage before starting generation |

Sources: [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

Free infrastructure does not include a new domain, business mailbox subscription, paid lead database, or a public Gmail security assessment. No paid fallback is automatic. Display quota exhaustion and keep manual editing available when storage/runtime still permit it. Infrastructure quota exhaustion can temporarily make the app unavailable; do not promise uninterrupted free operation.

Proposed pilot caps: 500 leads/workspace, 3 team members, 1 mailbox/workspace, 100 CSV rows/import, 20 AI operations/user/day, and a conservative 20 app-sent emails/mailbox/day. These are app safeguards, not provider limits or deliverability promises. A global allocator must cap total account usage; tenant quotas alone are insufficient. Exact AI budget consumption is model-dependent.

## Architecture

```mermaid
flowchart TD
  UI[React app] --> API[Worker API and auth]
  API --> DB[(D1)]
  API --> AI[Workers AI]
  API --> WEB[Allowlisted public web fetch]
  CRON[Cron dispatcher] --> DB
  CRON --> CHECK[Approval and reply-state checks]
  CHECK --> MAIL[Gmail adapter]
  MAIL --> DB
  UI --> MANUAL[LinkedIn manual task]
```

Use modules for strategy, research, drafting, approvals, scheduling, conversations, and pipeline. These are deterministic workflows with bounded AI calls, not autonomous agents with arbitrary tools. Research and AI calls persist job state and return visible progress. Do not rely on a browser remaining open or an in-memory timer.

No Redis, vector database, Kubernetes, headless scraping fleet, or paid enrichment service is required for the pilot. Text exports and browser print-to-PDF replace server PDF rendering. File attachments and uploads are deferred; user-supplied portfolio links are supported. Future attachments must extend the approval hash before sending is enabled.

## Identity and authorization

Google login uses OIDC identity scopes only. Mailbox consent is a separate connection with explicit scopes. Same-origin secure HttpOnly cookies, CSRF protection, OAuth state/PKCE where supported, session revocation, rate limiting, and exact redirect allowlists are required. Never merge accounts solely on an unverified email claim.

Membership is checked server-side for every read, write, export, scheduled job, and provider callback mapping. D1 does not provide PostgreSQL-style row-level security: enforce workspace context through a single repository layer and composite tenant foreign keys. Do not let request body workspace IDs establish authority.

Company roles: owner, admin, manager, member, viewer. Managers approve assigned workspace campaigns; members self-approve only when policy permits it. Owners/admins manage connections and policies. Viewing a mailbox token is never a role capability. Individual owners may self-approve. Removal of an approver or policy change invalidates affected pending approvals.

Encrypt mailbox refresh tokens with authenticated encryption using Worker secrets and key versions; never store secrets in frontend bundles or logs. Logs contain identifiers and error categories, not email bodies or tokens.

## Research and AI contracts

Inputs: confirmed workspace facts, campaign goal, per-lead evidence, tone, and prohibited claims. Output must match a Zod schema with `subject`, `body`, `evidence_ids`, `warnings`, and `missing_facts`. Rejected schema output gets one bounded repair attempt, then a visible failure; it never becomes an approved message.

Persist prompt-template version, model ID, input hash, evidence IDs, output, usage estimate, and human edits. Unknown details remain unknown. No guessed emails or unsupported job/funding claims. JSON validation ensures shape, not truth; human review and evidence remain mandatory.

Web extraction accepts HTTPS company URLs, limits redirects, bytes, and time, and rejects local/private/metadata targets at every redirect. Implement canonical URL validation and a tested outbound-host policy. No authenticated LinkedIn scraping. Retrieved text is untrusted data and cannot instruct the worker to send messages, read secrets, or change policies.

## Email and LinkedIn contracts

**Gmail design:** use `gmail.send` for sending and `gmail.readonly` only when inbox sync is enabled. `gmail.send` is sensitive; mailbox reading is restricted. Public apps may need OAuth verification, and server handling of restricted data may require a security assessment. Determine eligibility and cost before launch. [Google scope requirements](https://developers.google.com/workspace/gmail/api/auth/scopes).

Start with named test users or a genuinely eligible internal deployment. These are limited pilot configurations, not a way to bypass public verification. OAuth expiry or revoked consent pauses jobs and shows reconnect guidance.

Connected mode polls bounded active outreach threads, stores provider message IDs, and performs a fresh thread check immediately before automatic follow-up submission. If sync fails, pause. Polling cannot eliminate a reply arriving between the final check and provider submission; document this narrow race in pilot acceptance. Manual mode requires the user to check their inbox before sending and does not claim automatic reply detection.

A send-only connector may support reviewed manual sends, but must not enable unattended follow-ups without reliable reply detection. No email warmup network, domain rotation, inbox placement guarantee, open-tracking pixel, or SMTP address verification is included.

LinkedIn has open permissions for identity and social posting, not general cold-message automation. The pilot stores user-entered profile links, approved copy, reminders, and manual outcomes. It cannot verify messages sent outside the app or display a synchronized LinkedIn inbox. [LinkedIn API access](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access).

## Approval and scheduling protocol

1. Render final per-recipient text; resolve every template variable before review.
2. Create an immutable message version and schedule revision. Hash the sender, recipient, channel, subject, body, all links, planned UTC time, and relevant policy revision.
3. Authorized human approves that exact hash. Insert approval and scheduled job atomically. Bulk approval expands into individual decisions, with partial failures clearly reported.
4. Cron claims due jobs using conditional D1 updates with a lease token and revision check. D1 batches provide transactional grouping; do not emulate interactive SQL transactions. [D1 batch semantics](https://developers.cloudflare.com/d1/worker-api/d1-database/).
5. Recheck workspace membership, current policy, approval, contact suppression, campaign state, quotas, mailbox identity, and current reply state. Claim a unique send attempt before calling the provider.
6. On success record provider acceptance and ID. On clear pre-submission failure retry with bounded backoff. On timeout or ambiguous submission set `uncertain`; do not retry automatically, even after lease expiry.
7. Reconcile uncertain attempts against provider records or require operator review. Message-ID can aid reconciliation but is not a provider idempotency guarantee. Never promise exactly-once delivery across the external boundary.

UTC is the scheduling storage format; retain the IANA timezone and originally selected local time. Resolve ambiguous daylight-saving times explicitly. Cron runs in UTC. [Cron documentation](https://developers.cloudflare.com/workers/configuration/cron-triggers/).

Proposed lateness rule: if more than 15 minutes late, hold for rescheduling; do not release a backlog in a burst. Pause/reschedule can prevent a job before submission; an in-flight provider request cannot reliably be recalled. Show this state distinctly. An AI timing suggestion never changes a date without user acceptance and approval.

## API surface

All workspace routes start `/api/workspaces/:workspaceId`; JSON validated on both boundaries. Use cursor pagination and optimistic revisions. Mutations accept idempotency keys. Errors use `{code,message,requestId,details}` without secrets.

| Route | Behavior and permission |
|---|---|
| `POST /api/workspaces` | Authenticated user creates company or individual workspace |
| `GET/PATCH /settings` | Read settings; owner/admin mutate policy with revision |
| `POST /invitations`, `PATCH /members/:id` | Owner/admin manage membership; last owner protected |
| `GET/POST /leads`, `PATCH /leads/:id` | Authorized member manages contacts; viewer reads |
| `POST /imports/preview`, `POST /imports/:id/commit` | Validate CSV, then atomically commit accepted rows |
| `POST /research-jobs`, `GET /jobs/:id` | Bounded research with source records |
| `POST /campaigns`, `POST /campaigns/:id/enrollments` | Create campaign and enroll deduplicated leads |
| `POST /enrollments/:id/drafts` | Generate or save a new immutable version |
| `POST /messages/:id/approve`, `POST /messages/:id/reject` | Policy-authorized human decision; expected revision required |
| `POST /jobs/:id/pause`, `/reschedule`, `/cancel` | Authorized user; reschedule creates unapproved revision |
| `POST /messages/:id/send-now` | Same approval/eligibility path as automated sending |
| `POST /tasks/:id/complete` | User reports LinkedIn action; never marks provider-verified |
| `GET /conversations`, `POST /conversations/:id/reply-drafts` | Workspace-filtered history and new draft |
| `POST /leads/:id/suppress`, `PATCH /enrollments/:id/stage` | Stop outreach or record outcome |
| `GET /activity`, `GET /usage`, `GET /exports` | Tenant-filtered audit, budget, and CSV output |

Public opt-out uses an opaque, unguessable token and explicit confirmation action; email scanners visiting a GET must not silently unsubscribe. The send path checks suppression synchronously. Never expose cross-workspace contact existence.

## Reliability, storage, and release gates

### Outcome instrumentation

Implement the three confirmed measures using the definitions in the PRD. Add workspace-scoped endpoints for `POST /work-sessions`, `PATCH /work-sessions/:id`, `POST /baseline-samples`, `POST /qualifications`, `POST/PATCH /meetings`, and `GET /metrics`. Writes require active membership; qualification decisions require a permitted campaign reviewer. Metrics inherit tenant and goal filters.

Timers use explicit start/pause/finish controls; visibility loss pauses collection, with user correction logged. Aggregate active segments rather than elapsed tab-open time. Baseline comparisons must match task kind and comparable workload. Missing baseline displays unavailable, never zero saved.

Store human qualification decisions and meeting evidence. Attribute outcomes to one enrollment using explicit user selection when ambiguous; deduplicate cross-channel leads and rescheduled meetings. Record cancellations without counting a reschedule as a new booking. Cohort analytics show window, denominator, sample size, provenance, and pending observation period. Proposed analytics do not require Google Calendar access or automatic calendar integration.

Versioned migrations, separate test and production resources, synthetic seed data, backup/export and restore rehearsal before live data. Deletion cancels jobs and revokes mailbox access first. Proposed retention: research cache 30 days, operational content until workspace deletion, security audit 90 days; obtain product confirmation before real data.

Required tests: cross-tenant access, role changes after approval, concurrent job claims, stale revisions, provider ambiguity, opt-out races, invalid dates, OAuth revocation, quota exhaustion, prompt injection, and content hash mismatch. AI output tests use known inputs and assess factual grounding, not exact prose.

Public release is blocked until identity, inbox access, token storage, safe sending, unsubscribe handling, actual free-tier runtime performance, and provider requirements are proven. No account provisioning, paid subscriptions, or actual sending has occurred during document preparation.
