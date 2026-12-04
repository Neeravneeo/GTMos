---
title: GTM OS — Product Requirements Document
template: prd
version: 1.4.0
status: draft
created: 2026-12-04
updated: 2026-12-04
sources:
  - sources/original-prd.md
  - sources/six-document-guide.txt
  - design/DESIGN.md
  - User decisions in the GTM OS planning conversation
companions:
  - 02-TRD.md
  - 03-APP-FLOW.md
  - 04-UI-UX-BRIEF.md
  - 05-BACKEND-SCHEMA.md
  - 06-IMPLEMENTATION-PLAN.md
---

# GTM OS — Product Requirements Document

Working draft for the founder, product team, and coding agents. Confirmed decisions govern; labeled proposals remain open. No implementation or deployment is authorized by this document alone.

## Table of Contents

- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users

**GTM OS is an AI-assisted GTM engineer that helps people find opportunities, research contacts, prepare personalized outreach, schedule follow-ups, and manage conversations in one workspace. People inspect and approve what represents them before it is sent.**

Primary users are company GTM engineers, sales teams, and marketing teams. A second operating mode serves individual founders, freelancers finding clients, and job seekers contacting employers. The shared workflow changes its offer, audience, language, and pipeline labels by purpose; it does not promise jobs, clients, or sales.

The problem is fragmented research, outreach, scheduling, and follow-up work, coupled with the reputational risk of unchecked AI messages. A shared client portal may be added later, but it is not the product's central definition.

Confirmed decisions from Q&A:

| Topic | Decision |
|---|---|
| Operating modes | Company teams and individuals |
| Audience priority | Companies first; individual use cases supported by the common engine |
| First pilot segment | Agencies and service businesses selling to companies |
| Human control | Exact outbound content must be reviewed before sending |
| Timing | User-selected send and follow-up times per lead |
| Execution | Manual sending and automated execution of approved messages |
| Permissions | Individuals self-approve; company approval policy is configurable |
| Launch channels | Email and LinkedIn only |
| Email provider | Gmail, confirmed by the user |
| Pilot outcomes | Track all three: time saved, qualified replies, and booked meetings |
| Later channels | Slack and Microsoft Teams for internal and external conversations, kept separate |
| Technology | Assistant-selected stack; Cloudflare hosting; free tools and free tiers preferred |
| Design | ORYZO-inspired warm-dark editorial styling |

The original PRD is retained as a vision source. Its autonomous copy changes, full agent swarm, PostgreSQL/vector stack, meeting guarantees, and 16-week roadmap are not current commitments. The perception document is background, not proof of staff, clients, market demand, or founder traits.

### Initial customer and scenario

The user accepted the recommended starting segment: agencies and service businesses selling B2B services. The first complete scenario is a founder or business-development operator turning a clear service offer into researched prospects, approved Gmail outreach, LinkedIn manual tasks, scheduled follow-ups, and qualified discovery calls.

Example service categories include software development, marketing/design, and consulting. These are candidate subsegments, not three separate launch products. Select the first real pilot participants from the founder's accessible network. The service provider is the GTM OS customer; the companies they contact are prospects. Do not confuse this segment choice with the founder operating a DFY agency for every customer.

Onboarding must capture the service, buyer problem, delivery scope, proof/portfolio, target company criteria, intended decision-maker, geography, exclusions, and desired next step. Unknown pricing or results remain blank. Do not invent case studies or guarantee commercial outcomes. Company and individual modes remain in the design; other industries and specialized job-search/freelance journeys follow the shared engine without displacing this pilot priority.

## OKRs
<!-- open -->

These are proposed pilot measures, not approved commercial targets. Baselines are unknown. Read weekly during the pilot; do not claim improvement until measured against the user's existing workflow.

| ID and objective | Passable | Good | Excellent | Measurement |
|---|---|---|---|---|
| OKR-1 — Faster preparation: shorten time from confirmed product facts to first approved outreach | Median under 60 minutes | Under 30 minutes | Under 15 minutes | Timestamped onboarding completion and first approval; report sample size and active user time separately |
| OKR-2 — Useful drafts: reduce rewriting burden | 50% of reviewed drafts accepted with no major rewrite | 75% | 90% | Reviewer labels each decision: unchanged, minor edit, major rewrite, rejected |
| OKR-3 — Reliable scheduling: execute eligible approved email jobs near requested time | 95% within 5 minutes | 99% within 2 minutes | 99.9% within 1 minute | Compare requested time and provider acceptance; show blocked and failed jobs separately |

Counter-metrics: unauthorized sends and cross-workspace exposure must remain zero; measure bounced messages, opt-outs, stale approvals, uncertain sends, and messages blocked by quota. Do not improve speed by skipping review. Do not equate provider acceptance with delivery or inbox placement.

The user confirmed all three business outcomes below. Measurement definitions are proposed; numerical targets remain open until the cohort and baseline are known. Draft quality and scheduling remain supporting quality checks.

| ID and outcome | Definition | Collection and interpretation |
|---|---|---|
| OKR-4 — Time saved | Matched baseline active minutes minus actual active minutes for the same research/draft/review/follow-up task; percentage = difference / baseline | Capture baseline samples and explicit start/pause/finish sessions. Include review/correction time; exclude background AI wait and idle time. Show negative savings honestly. |
| OKR-5 — Qualified replies | Distinct contacted leads with a human-confirmed reply satisfying the campaign rubric / distinct contacted leads in that cohort | Store reply, reason, reviewer, and rubric version. Out-of-office, opt-outs, and generic acknowledgments do not count. Show count and rate. |
| OKR-6 — Booked meetings | Distinct outreach-attributed meetings accepted by both parties, with date/time and evidence; also report leads with meetings / contacted leads | Record manually with conversation evidence initially. Suggested times and booking-link clicks are not bookings. Show scheduled, held, canceled, and no-show separately. |

Report all three by campaign and goal. Proposed window: weekly first-contact cohorts with a 30-day reply/meeting observation window; mark immature cohorts. Count each lead once per cohort for reply/conversion rates regardless of follow-up count or channel. Separate provider-accepted email from manually reported LinkedIn activity; neither proves delivery. Freeze qualification criteria before comparison; changes create a new rubric version.

Job-seeker qualification means relevant employer interest and meetings may be interviews. Freelancer qualification means credible interest against service criteria. Operational attribution does not prove that GTM OS caused the result. No time-saving figure is inferred merely from generated-message counts.

## Scope and non-goals

The pilot must cover one full outreach loop, including preparation, approval, scheduling, action, and outcome recording.

| In the pilot design | Practical boundary |
|---|---|
| Company and individual workspaces | Shared data model; individual goals are business, freelance, or job search |
| Onboarding and editable offer facts | URL or text; manual correction when extraction is incomplete |
| Strategy/playbook | Editable ICP, offer, proof, tone, exclusions, and a small sequence template set |
| Lead management and research | CSV/manual entry, user-provided URLs, public company-page research with citations |
| Email drafts and follow-ups | User-visible final messages, dates, sender, recipient, and links |
| Email execution | Manual mode first; connected sending and safe automation gated on provider readiness |
| LinkedIn workflow | Proposed implementation: drafts, profile links, scheduled reminders, manual completion logging |
| Approval controls | Self-approval or manager review by company policy; immutable approved versions |
| Pipeline and activity | Shared timeline, task ownership, basic outcome counts; no invented read receipts |
| Basic team administration | Membership, roles, mailbox ownership, audit trail |

The accepted first-release plan uses LinkedIn drafts, reminders, and manual sending. General messaging access is not among LinkedIn's open developer permissions; automated messaging requires separately validated access.

Gmail is confirmed as the first connected email provider. Connection and public-launch feasibility gates still apply.

Deferred: Slack/Teams integrations, Outlook, agency-wide supervisor console, payments, call recording/coaching, automated proposals, vector memory, external CRM sync, continuous buying-signal feeds, paid enrichment, marketplace, and unattended LinkedIn actions. Revisit after the first outreach loop is validated and resources are agreed.

The zero-subscription pilot can use existing mailboxes and manual channel actions. Fully connected public inbox access may need provider verification and paid assessment. Do not silently substitute a manual tool for the requested automation; present the release gates in the implementation plan.

Never include unreviewed AI sending, fabricated contact details, guaranteed placement/results, or automatic paid upgrades.

## Invariants

- **INV-1 — Reviewed outbound:** Every app-dispatched message matches an explicitly approved recipient-specific version. Review includes sender, recipient, channel, subject, body, links, and schedule. Bulk approval means reviewing all included messages, not approving unseen future generations.
- **INV-2 — Approval invalidation:** Content, recipient, sender, channel, or schedule changes invalidate approval for affected unsent messages. A qualified approver may edit and reapprove in the same explicit action.
- **INV-3 — Workspace boundaries:** Users and automated jobs access only their authorized workspace records. An individual may belong to several workspaces without sharing their data between them.
- **INV-4 — Human accountability:** Record the author, approver, scheduler, executor, and decision timestamps. The AI is never an approver.
- **INV-5 — Stop conditions:** Known replies, opt-outs, hard bounces, disconnection, suppression, or withdrawn approval block later automated outreach. Unknown or stale inbox state pauses automation.
- **INV-6 — Honest status:** Distinguish approved, scheduled, sent/provider-accepted, manually reported, failed, blocked, and uncertain. Never automatically retry an ambiguous external send.
- **INV-7 — Source integrity:** Research distinguishes sourced facts from inference and unknowns. External page content cannot grant tool permissions or change guardrails.
- **INV-8 — Free-first operation:** Enforce app quotas; no paid service, model, or upgrade is enabled automatically.

## Shared nouns and seams

| Noun | Meaning and authoritative record |
|---|---|
| Workspace | Tenant; company or individual; app database |
| Membership | User's role and status in one workspace; app database |
| Goal | Business development, freelance work, or job search; workspace default with campaign override |
| Lead | Workspace-owned person and available contact endpoints; app database |
| Account | Target company, employer, or client organization; app database |
| Campaign | Strategy snapshot and group of lead sequences; app database |
| Enrollment | One lead's participation in one campaign |
| Message version | Immutable resolved outbound text and envelope |
| Approval | Person's decision over a message version and schedule revision |
| Scheduled job | Due action referring to that exact approval |
| Conversation | Provider thread or manually recorded LinkedIn interaction |
| Evidence | Source URL, excerpt, retrieval date, and confidence classification |

Cloudflare runs the application. Gmail, if connected, remains the delivery and mailbox authority. LinkedIn remains the manual action surface. The app owns task and approval state, not a claim that external activity definitely occurred.

## Journeys

- **UJ-1 — Company outreach:** A GTM engineer sets offer and target criteria, imports or adds leads, reviews research, drafts outreach, routes it through the company's approval policy, schedules email and LinkedIn actions, and tracks replies with the sales team.
- **UJ-2 — Individual outreach:** A founder, freelancer, or job seeker states a goal, supplies an offer or experience, selects prospects, reviews every message, sets follow-up times, and manages responses personally.
- **UJ-3 — Follow-up control:** The user sees upcoming actions per lead, edits or pauses them, reviews AI-generated follow-up content, and approves exact versions before manual or scheduled execution.

```mermaid
flowchart LR
  A[Offer and target] --> B[Lead research]
  B --> C[Draft exact messages]
  C --> E[User-selected schedule]
  E --> D[Human review]
  D -->|Changes requested| C
  D -->|Approved| F[Final eligibility check]
  F --> G[Email execution]
  F --> H[LinkedIn manual task]
  G --> I[Reply and outcome tracking]
  H --> I
  I -->|Reply or opt-out| J[Stop pending outreach]
```

Changing a schedule after approval requires a new approval.

## Epic map
<!-- open -->

Proposed implementation grouping; validate through the pilot rather than treating it as a committed delivery schedule.

### E01 — Workspace and onboarding
Company or individual users create an isolated workspace and confirm product facts. A user can finish onboarding and invite a teammate without exposing another workspace. Supports OKR-1. Build first because every other capability needs ownership and permissions.

### E02 — Lead intelligence
Users import contacts and assemble source-backed account research. Missing data stays visible. Supports OKR-1 and OKR-2; depends on E01. Saved detail: company-first workflows must also accommodate freelancer and employer targets.

### E03 — Drafting and approval
Users turn approved facts into recipient-specific email and LinkedIn drafts, then apply their company approval policy. Supports OKR-2 and INV-1. Depends on E01/E02. Saved detail: users must know exactly what represents their company before it leaves.

### E04 — Scheduling and execution
Users choose each lead's dates, run manual actions, and enable approved email automation when connection gates pass. Supports OKR-3. Depends on E03. Saved detail: both manual and AI-assisted follow-ups are required.

### E05 — Replies and pipeline
Users stop follow-ups, respond with reviewed drafts, and update outcomes. Reliable reply awareness is a dependency for E04 automatic follow-ups. Supports all three OKRs through outcome feedback.

## Deferred decisions and risks
<!-- open -->

| ID | Decision or risk | Who settles it and when |
|---|---|---|
| OQ-1 | First service subsegment and prospect geography within the confirmed agency/services audience | Founder, using actual pilot participants before recruitment |
| OQ-2 | Numerical targets and baselines for all three confirmed outcomes | Founder, after baseline sampling and before pilot grading |
| OQ-3 | Pilot size, staffing, and launch date | Founder, before schedule commitment |
| OQ-4 | Future LinkedIn API access beyond the accepted manual pilot | Engineering, only when evaluating an expanded integration |
| OQ-5 | Provider approval or assessment expenses versus strict zero spend | Founder, after provider feasibility spike and before public launch |
| OQ-6 | Market-specific outreach/privacy requirements and retention | Product owner, before real external campaigns |

Risks: free quotas restrict scale; data quality limits personalization; sender access may be revoked; provider outages can make send outcomes uncertain. Stop rather than guess. Long-term agency/self-serve pricing and the original revenue targets remain unvalidated.
