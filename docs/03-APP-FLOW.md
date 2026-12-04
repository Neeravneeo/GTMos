---
title: GTM OS — App Flow Document
status: draft
created: 2026-12-04
sources:
  - 01-PRD.md
  - 02-TRD.md
---

# GTM OS — App Flow Document

This is the proposed pilot interaction contract. The [PRD](01-PRD.md) owns priorities; the [TRD](02-TRD.md) owns connector and dispatch constraints. Both operating modes use the same workflow. Company mode adds collaboration and approval policy; individual mode adapts goal labels.

## Navigation and shared behavior

Desktop sidebar: Overview, Leads, Campaigns, Approvals, Schedule, Conversations, Pipeline. Bottom items: Settings and Help. Workspace switcher stays visible. Top bar shows active workspace, search within that workspace, and action alerts. No global cross-tenant search.

Mobile: compact navigation drawer, full-screen editors and review panels, list alternatives to pipeline boards. Preserve unsaved edits on navigation with explicit save/discard choice. Back navigation restores filters. Loading states never show fabricated data. A workspace switch clears cached lists and verifies new membership before rendering.

Every asynchronous action has pending, success, recoverable error, and terminal error states. Disable duplicate submission while pending; server idempotency remains required. If a permission changes mid-action, preserve text locally and explain that a permitted user must complete the action.

## Screen inventory

| Screen / route | Main actions and next state | Empty, failure, and success behavior |
|---|---|---|
| Welcome `/` | Sign in; view product description | Marketing content uses ORYZO direction; no unsupported results claims |
| Sign in `/login` | Continue with Google; return to intended authorized route | Denied OAuth returns with retry; loading blocks repeat; session expiry preserves safe return path |
| Workspace chooser `/workspaces` | Open workspace; create company/individual | First visit opens creation; revoked memberships disappear |
| Create `/onboarding/workspace` | Select mode, name, timezone, goal | Required fields inline; prevent double creation; success advances to offer |
| Offer `/onboarding/offer` | Paste URL/text; extract; edit facts; confirm | Fetch failure allows manual entry; unsupported claims flagged; confirmation creates versioned facts |
| Strategy `/onboarding/strategy` | Set target roles, geography, offer, exclusions, tone | AI proposal is editable; missing information shown; save advances to connection choice |
| Connect `/onboarding/channels` | Connect Gmail, choose manual email, add LinkedIn profile | Explain scopes before redirect; failed/unsupported access leaves manual mode available |
| Overview `/w/:id` | Review drafts, open due tasks, see blocked work | Empty workspace offers Add leads; counts distinguish overdue, blocked, and uncertain |
| Leads `/w/:id/leads` | Add, import, filter, assign, research, enroll | Empty filtered result offers clear filters; deduplicated contacts show existing lead |
| Import `/w/:id/leads/import` | Upload CSV, map columns, preview, commit valid rows | Display invalid rows and conflicts before commit; oversized import rejected; export error report |
| Lead detail `/w/:id/leads/:leadId` | Edit contact, review evidence, set schedule, suppress | Missing address means email unavailable; unknown research stays unknown; timeline shows user/provider provenance |
| Campaigns `/w/:id/campaigns` | Create campaign, inspect status, pause | No campaigns offers guided creation; paused campaigns show consequences for pending jobs |
| Campaign detail `/w/:id/campaigns/:campaignId` | Goal, strategy snapshot, members, leads, sequence | Saving strategy does not silently rewrite approved messages; affected drafts can be regenerated for review |
| Draft editor `/w/:id/messages/:messageId` | Edit, generate, save version, request review | Dirty state shown; AI failure preserves prior version; placeholders block review submission |
| Approval queue `/w/:id/approvals` | Inspect, approve, reject, request changes | No pending work shows next scheduled actions; stale revision returns to review with diff |
| Schedule `/w/:id/schedule` | Set per-lead times, pause, cancel, reschedule | Show timezone and local/UTC preview; past time rejected; late jobs need explicit rescheduling |
| Conversations `/w/:id/conversations` | Read synced email, record manual reply, draft response | Disconnected state shows last sync; no claim of live LinkedIn sync; reconnect does not send backlog |
| Pipeline `/w/:id/pipeline` | Change stage, assign owner, record outcome | Every stage change audited; undo creates a new event; suppression overrides active stage |
| Task detail `/w/:id/tasks/:taskId` | Copy approved LinkedIn text, open profile, mark completed | Copy is not sent; completion asks actual time and optionally pasted text if changed externally |
| Settings `/w/:id/settings` | Workspace, members, policy, channels, usage, audit, export/delete | Role-based controls; last owner cannot leave; delete requires confirmation and stops jobs |
| Invitation `/invite/:token` | Sign in and accept matching invitation | Expired/revoked/mismatched email explains recovery; success opens invited workspace |
| Opt-out `/unsubscribe/:token` | Confirm stop, then success receipt | Invalid token returns generic message; repeat confirmation succeeds idempotently |

## Onboarding flow

For the first agency/services pilot, onboarding asks “What service do you sell, which companies need it, and what evidence can you share?” Confirm the service offer, scope, buyer roles, company criteria, geography, proof/portfolio links, exclusions, and desired next step. Show “Business development” as the company default while preserving other individual goals.

The initial walkthrough is service offer, target company, decision-maker, research evidence, personalized outreach, human approval, follow-up schedule, reply, and discovery call. A prospect expresses relevant interest only when a human confirms fit against that campaign's rubric. Do not treat every reply as qualified or every proposed call as booked.

```mermaid
flowchart TD
  A[Sign in] --> B{Workspace exists?}
  B -->|Yes| C[Choose workspace]
  B -->|No| D[Company or individual]
  D --> E[Goal and timezone]
  E --> F[Offer and target facts]
  F --> G[Review strategy]
  G --> H{Email access ready?}
  H -->|Yes| I[Connect mailbox]
  H -->|No| J[Manual email mode]
  I --> K[Add first leads]
  J --> K
  C --> K
```

Individual goals change helper copy: employer/job title for job search, client/service for freelancing, buyer/product for business. Company accounts show campaign owners and approval settings. Do not create separate applications or duplicate tables for these goals.

## Lead discovery and research

Pilot discovery starts with manual leads, user CSV, or supplied company URLs. The app suggests target criteria and research angles; it does not claim a free global contact database. Each evidence card includes source URL, captured date, excerpt, and fact/inference/unknown status.

Research creates a visible job. Partial results can be saved; failed sources stay flagged. User-entered contact data is labeled user-provided, not verified. Updating an email address invalidates unsent versions using the old address. Suppression requires a reason and immediately cancels/blocks pending outreach.

## Compose, review, and approve

Draft editor displays three coordinated areas: lead/evidence, editable message, and send settings. Review preview is the actual plain-text message, including signature, opt-out line, and every resolved link. Pilot excludes attachments; a disabled control explains this rather than dropping a file silently.

Approval summary shows sender identity, recipient, channel, campaign, content version, every follow-up date, timezone, and execution mode. Reviewers can approve one message or a fully expanded sequence. Selecting a row is not proof of review: bulk review must expose every final message and explicit count.

| Action | Required behavior |
|---|---|
| Generate | Creates a new unapproved version; never overwrites approval |
| Save draft | Saves content, not permission to send |
| Request approval | Assigns review to permitted approvers |
| Approve and schedule | Approves exact content and schedule; eligibility may still block dispatch |
| Approve for manual action | Unlocks copy/open or reviewed send-now flow |
| Edit and approve | Only a permitted approver can create and approve the replacement version |
| Reject | Requires reason; returns to author with preserved previous version |
| Reschedule | Shows new local/UTC time and requires approval for the changed revision |
| Send now | Requires approval of the immediate-send action; uses the same server checks |

Manager-review policy prevents ordinary members from approving their own draft. A manager may review their own only if policy explicitly permits it. Policy defaults and the exact four-eyes requirement remain configurable; no implicit bypass for an API caller.

## Scheduling and follow-ups

Each enrollment contains an initial message and individually scheduled follow-ups. Optional relative delay is a UI helper; resolve it into an explicit time before approval. Show a sequence warning if times are reversed or overlap. A later step cannot run before the prior step is recorded complete.

Manual mode creates a task at the requested time. Automatic email mode dispatches only when its reviewed version and provider checks remain valid. AI may suggest copy or timing, but both remain pending until reviewed.

States: draft, awaiting approval, scheduled, due/manual, executing, sent, manually completed, blocked, paused, canceled, failed, uncertain. A failed or canceled previous step holds later steps. Reconnect or quota reset never silently releases a late backlog.

If a reply arrives, stop later steps across the lead's active outreach enrollments within the workspace and show the conversation. Out-of-office messages pause pending review rather than continuing blindly. An unsubscribe or hard bounce suppresses that endpoint. Manual LinkedIn replies require user recording; the UI states this limitation near the task.

## Conversations and outcome tracking

Email threads show last synchronization time and provider provenance. Reply classification is an editable suggestion: interested, objection, referral, out-of-office, not interested, unsubscribe, or unknown. Every generated reply returns to the approval flow.

Shared canonical pipeline: new, researched, drafting, approved, contacted, replied, meeting, won, lost, archived. Individual UI can label meeting as interview and won as hired, while recording explicit outcome kind. A meeting is entered manually or linked to an external calendar URL; no automatic booking promise.

## Measuring the three confirmed outcomes

Overview and campaign detail show time saved, qualified replies, and booked meetings with filters for goal and cohort. Each card opens its underlying records. Missing baseline displays “Baseline needed”; immature cohorts display “Still collecting results.”

On research, drafting, and review screens, an optional Start/Pause/Finish work timer records active segments. Users may correct time with a reason. A baseline setup panel records comparable pre-GTM OS tasks. Time savings include review and corrections.

Conversation actions include “Qualify reply,” which displays the campaign rubric and requires a reason, and “Record meeting,” which requires accepted date/time, lead, evidence, and attributed campaign. A meeting suggestion cannot be booked automatically. Reschedule edits the existing meeting; cancellation, held, and no-show are distinct states. Negative or unqualified replies remain visible in total reply reporting.

## Company administration

Invite by email with expiring link that the administrator copies; no extra transactional-mail service is required for the pilot. An invitation grants access only after sign-in and email match. Admins select self-approval or manager-review policy. Removing a member cancels their pending approval authority and pauses affected jobs for reassignment.

Mailbox connection belongs to a workspace and has an identified owner. Proposed default: one active sending workspace per mailbox to avoid cross-workspace reputation and quota ambiguity. Disconnect revokes access where supported, removes stored refresh credentials, and pauses all associated work.

## Billing and unresolved decisions

No checkout, paid upgrade, or subscription UI in the pilot. Usage page shows remaining app allocations and explains blocked features. Exhaustion offers retry after reset or manual work, not an unapproved purchase.

Open decisions inherited from PRD: numerical outcome targets, launch capacity, service subsegment, and prospect geography. Manual LinkedIn actions are part of the accepted pilot plan. Review flows first with an agency/services operator; also test an individual journey to protect the shared operating mode.
