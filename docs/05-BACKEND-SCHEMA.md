---
title: GTM OS — Backend Schema Document
status: draft
created: 2026-12-04
sources:
  - 01-PRD.md
  - 02-TRD.md
  - 03-APP-FLOW.md
---

# GTM OS — Backend Schema Document

Proposed D1 relational schema for the pilot. This is a design contract, not an applied migration. Drizzle migrations and the selected authentication package must be checked against it before implementation.

## Types and conventions

Use SQLite `TEXT` for application-generated opaque IDs, strings, enums, and JSON; `INTEGER` for timestamps in UTC milliseconds, counts, and booleans; `REAL` only for estimates that are not money. Monetary values, if added, use integer minor units plus currency. JSON columns require `json_valid` and application Zod validation. Booleans use `CHECK (... IN (0,1))`.

Notation: `T` = TEXT, `I` = INTEGER, `J` = JSON stored as TEXT, `?` = nullable. All other fields are required. `id T PK` is the primary key unless a composite key is stated. Mutable records carry `created_at I`, `updated_at I`, and `revision I DEFAULT 1`. Immutable records carry `created_at I`. These common fields apply unless explicitly noted.

Every tenant table has `workspace_id T FK workspaces.id`, plus `UNIQUE(workspace_id,id)`. Tenant-to-tenant links use composite foreign keys `(workspace_id,parent_id)` referencing `(workspace_id,id)`, not globally valid IDs alone. Enable foreign-key enforcement in tests and migrations. Identity references point to global users; membership authorization remains a service-layer requirement.

Defaults are explicit in migrations. Do not default an approval, verified contact, or completed send to true. Normalize email by trimming and case folding for lookup; do not strip dots or plus aliases. Preserve the original address for display. Parse and canonicalize profile URLs; reject unsafe schemes.

## Identity and tenancy

| Table | Columns beyond common fields | Keys, constraints, and indexes |
|---|---|---|
| `users` | `id T PK`, `name T`, `email T`, `email_verified I DEFAULT 0`, `image T?`, `default_timezone T` | Unique normalized email; no outreach OAuth credentials here |
| `sessions` | `id T PK`, `user_id T FK users`, `token T`, `expires_at I`, `ip_address T?`, `user_agent T?` | Unique token; index user and expiry; library-owned session behavior |
| `auth_accounts` | `id T PK`, `user_id T FK users`, `provider_id T`, `account_id T`, `access_token T?`, `refresh_token T?`, `id_token T?`, `access_token_expires_at I?`, `refresh_token_expires_at I?`, `scope T?`, `password T?` | Unique provider/account; Google OIDC only; drop unused identity tokens after use where library supports it; no password login enabled |
| `auth_verifications` | `id T PK`, `identifier T`, `value T`, `expires_at I` | Library-generated schema; index identifier and expiry |
| `workspaces` | `id T PK`, `name T`, `kind T`, `default_goal T`, `timezone T`, `status T`, `created_by T FK users`, `settings_json J` | Kind company/individual; goal business/freelance/job_search; status active/paused/deleting/deleted |
| `memberships` | `id T PK`, `user_id T FK users`, `role T`, `status T` | Unique workspace/user; role owner/admin/manager/member/viewer; status active/revoked; index user/status |
| `invitations` | `id T PK`, `email T`, `role T`, `token_hash T`, `expires_at I`, `invited_by T FK users`, `accepted_by T? FK users`, `accepted_at I?`, `revoked_at I?` | Unique token hash; index workspace/email/expiry; membership grant validates verified email |
| `approval_policies` | `id T PK`, `version I`, `mode T`, `allow_self_review I`, `created_by T FK users`, `retired_at I?` | Immutable history except retirement; unique workspace/version; mode self_or_manager/manager_required; workspace settings references current policy |

Auth table columns are the intended logical mapping. Generate the exact Better Auth adapter schema from pinned packages; retain package-required fields and indexes. Map names explicitly. Session/token encryption must remain compatible with the adapter; never implement an incompatible custom hash without an adapter. Restrict database access and avoid logging session tokens.

## Product facts, prospects, and evidence

For the confirmed agency/services pilot, validate `workspace_fact_versions.facts_json` with a versioned schema containing `service_offer`, `buyer_problem`, `delivery_scope`, `proof_points`, `portfolio_urls`, `target_company_criteria`, `buyer_roles`, `geographies`, `exclusions`, and `desired_next_step`. Each proof point carries source provenance and human confirmation; empty or unknown values are valid until a downstream action requires them. Campaign strategy snapshots the relevant targeting and qualification criteria. This segment specialization requires no separate agency-specific contact or message tables.

| Table | Columns beyond common fields | Keys, constraints, and indexes |
|---|---|---|
| `workspace_fact_versions` | `id T PK`, `version I`, `facts_json J`, `confirmed_by T? FK users`, `confirmed_at I?`, `source_url T?` | Immutable; unique workspace/version; facts include offer, proof, prices if supplied, tone, exclusions |
| `accounts` | `id T PK`, `name T`, `domain T?`, `website_url T?`, `industry T?`, `country T?`, `notes T?` | Unique workspace/domain when nonnull; index workspace/name |
| `leads` | `id T PK`, `account_id T? FK accounts`, `full_name T`, `job_title T?`, `owner_user_id T? FK users`, `status T`, `notes T?`, `source_kind T`, `source_url T?` | Status active/archived; index workspace/owner/status; owner must be active member |
| `contact_endpoints` | `id T PK`, `lead_id T FK leads`, `channel T`, `value T`, `normalized_value T`, `verification_status T`, `verified_at I?`, `source_kind T` | Unique workspace/channel/normalized_value; channel email/linkedin; verification unknown/user_confirmed/provider_verified/invalid; do not label public-page addresses deliverable |
| `evidence` | `id T PK`, `account_id T? FK accounts`, `lead_id T? FK leads`, `source_url T`, `excerpt T`, `fact_json J`, `classification T`, `retrieved_at I`, `expires_at I?`, `job_id T? FK research_jobs` | At least one account/lead; classification sourced/inferred/unknown; index workspace/lead/retrieved_at |
| `research_jobs` | `id T PK`, `account_id T? FK accounts`, `lead_id T? FK leads`, `status T`, `requested_by T FK users`, `input_json J`, `result_json J?`, `error_code T?`, `started_at I?`, `finished_at I?`, `lease_token T?`, `lease_until I?` | Status queued/running/partial/succeeded/failed/canceled; index status/created_at for dispatcher and workspace/id for UI |
| `imports` | `id T PK`, `requested_by T FK users`, `status T`, `mapping_json J`, `preview_json J`, `row_count I`, `accepted_count I`, `error_count I`, `expires_at I` | Cap preview size; no persistent original upload; unique client idempotency via request table |

Normalize endpoints separately so one lead can have email and LinkedIn without conflating contact identity. Conflicting duplicate endpoints require user merge/rejection, not silent reassignment. Dedupe is workspace-local; never reveal another tenant's matching contact.

## Campaigns, messages, approvals, and tasks

| Table | Columns beyond common fields | Keys, constraints, and indexes |
|---|---|---|
| `campaigns` | `id T PK`, `name T`, `goal T`, `owner_user_id T FK users`, `fact_version_id T FK workspace_fact_versions`, `strategy_json J`, `status T` | Status draft/active/paused/completed/archived; index workspace/status |
| `enrollments` | `id T PK`, `campaign_id T FK campaigns`, `lead_id T FK leads`, `owner_user_id T FK users`, `stage T`, `status T`, `outcome_kind T?`, `stop_reason T?`, `stopped_at I?` | Unique workspace/campaign/lead; stages from App Flow; status active/paused/stopped/completed; index workspace/lead/status |
| `message_versions` | `id T PK`, `enrollment_id T FK enrollments`, `step_no I`, `version I`, `endpoint_id T FK contact_endpoints`, `mailbox_id T? FK mailboxes`, `channel T`, `sender_snapshot T`, `recipient_snapshot T`, `subject T?`, `body T`, `links_json J`, `evidence_ids_json J`, `content_hash T`, `author_user_id T FK users`, `ai_run_id T? FK ai_runs` | Immutable; unique workspace/enrollment/step/version; email requires mailbox for connected execution; unresolved variables prohibited |
| `schedule_versions` | `id T PK`, `message_version_id T FK message_versions`, `version I`, `mode T`, `scheduled_at I`, `timezone T`, `local_time_text T`, `previous_job_id T? FK scheduled_jobs`, `created_by T FK users` | Immutable; unique workspace/message/version; mode manual/automatic; LinkedIn must be manual |
| `approvals` | `id T PK`, `message_version_id T FK message_versions`, `schedule_version_id T FK schedule_versions`, `policy_id T FK approval_policies`, `decision T`, `approver_user_id T FK users`, `review_label T?`, `approved_payload_hash T`, `reason T?`, `revoked_at I?`, `revoked_by T? FK users` | Decision approved/rejected; index workspace/message/created_at; approval content immutable, revocation explicitly audited |
| `scheduled_jobs` | `id T PK`, `enrollment_id T FK enrollments`, `approval_id T FK approvals`, `schedule_version_id T FK schedule_versions`, `status T`, `due_at I`, `next_attempt_at I`, `lease_token T?`, `lease_until I?`, `attempt_count I DEFAULT 0`, `blocked_reason T?`, `completed_at I?` | Unique workspace/schedule_version and workspace/approval; index status/next_attempt_at/due_at; index workspace/enrollment/status |
| `send_attempts` | `id T PK`, `job_id T FK scheduled_jobs`, `attempt_no I`, `attempt_key T`, `status T`, `provider T`, `provider_message_id T?`, `provider_thread_id T?`, `rfc_message_id T`, `submitted_at I?`, `resolved_at I?`, `error_code T?` | Unique attempt_key; unique workspace/job/attempt_no; partial unique active submission per job; statuses prepared/submitting/accepted/definite_failure/uncertain |
| `manual_actions` | `id T PK`, `job_id T FK scheduled_jobs`, `performed_by T FK users`, `performed_at I`, `outcome T`, `reported_text T?`, `notes T?` | Immutable; index workspace/job; outcome sent/skipped/reply_received; differing externally sent text labeled user-reported, never silently substituted |
| `ai_runs` | `id T PK`, `kind T`, `model_id T`, `prompt_version T`, `input_hash T`, `evidence_ids_json J`, `status T`, `output_json J?`, `usage_estimate I`, `error_code T?`, `requested_by T FK users`, `finished_at I?` | Index workspace/created_at; kind strategy/research/draft/classification; status queued/running/succeeded/failed/canceled |

Additional relational consistency: approval's schedule must reference the same message; job's schedule must match its approval; job's enrollment must match that message. Enforce through composite unique keys and foreign keys or tested insert triggers, in addition to service validation. Do not leave these as unenforced comments in the migration.

## Mailboxes, conversations, and suppression

| Table | Columns beyond common fields | Keys, constraints, and indexes |
|---|---|---|
| `mailboxes` | `id T PK`, `owner_user_id T FK users`, `provider T`, `provider_account_id T`, `email T`, `status T`, `scopes_json J`, `token_ciphertext T?`, `token_nonce T?`, `key_version I?`, `token_expires_at I?`, `sync_cursor T?`, `last_synced_at I?`, `daily_send_cap I`, `error_code T?` | Proposed global unique provider/account for one active workspace; index workspace/status; status connected/stale/reconnect_required/disconnected |
| `conversations` | `id T PK`, `lead_id T FK leads`, `mailbox_id T? FK mailboxes`, `channel T`, `provider_thread_id T?`, `status T`, `last_message_at I?`, `last_synced_at I?`, `last_reply_at I?` | Unique workspace/mailbox/provider_thread when nonnull; index workspace/last_message_at |
| `conversation_messages` | `id T PK`, `conversation_id T FK conversations`, `mailbox_id T? FK mailboxes`, `provider_message_id T?`, `message_version_id T? FK message_versions`, `direction T`, `provenance T`, `sender T`, `recipient T`, `subject T?`, `body T`, `occurred_at I`, `classification T?`, `classification_confirmed_by T? FK users` | Immutable source body; index workspace/conversation/occurred_at; unique workspace/mailbox/provider_message when nonnull; provenance provider/user_reported; mailbox must match parent conversation |
| `suppressions` | `id T PK`, `channel T`, `normalized_value T`, `reason T`, `source T`, `created_by T? FK users`, `revoked_at I?` | One active suppression per workspace/channel/value; index same fields; user opt-outs cannot be overridden casually |
| `opt_out_tokens` | `id T PK`, `endpoint_id T FK contact_endpoints`, `token_hash T`, `used_at I?`, `revoked_at I?` | Unique token hash; no raw addresses in token URL; repeated confirmations idempotent |
| `usage_buckets` | `id T PK`, `bucket_date T`, `resource T`, `used I DEFAULT 0`, `reserved I DEFAULT 0`, `hard_limit I` | Unique workspace/date/resource; nonnegative checks; atomic reservation before work |
| `audit_events` | `id T PK`, `actor_user_id T? FK users`, `actor_kind T`, `event_type T`, `entity_type T`, `entity_id T`, `request_id T`, `safe_metadata_json J` | Append-only; index workspace/created_at and workspace/entity_type/entity_id; no raw credentials or full email bodies |
| `idempotency_requests` | `id T PK`, `actor_user_id T FK users`, `request_key T`, `request_hash T`, `status T`, `result_json J?`, `expires_at I` | Unique workspace/actor/request_key; different payload under same key returns conflict |

Add global `platform_usage_buckets(resource T, bucket_date T, used I, reserved I, hard_limit I)` with composite primary key `(resource,bucket_date)`. This is service-only and contains no customer content. Reserve platform and workspace capacity together; release failed reservations. Provider rate limits are independent of app quota.

Suppression scope is workspace-wide across all its campaigns and senders. A global abuse block may be added as a service-only control; never surface another tenant's opt-outs. Stop lead-level cross-channel tasks after a recorded reply, while endpoint-level bounces invalidate only the failed endpoint unless the user decides otherwise.

## Outcome measurement tables

These tables implement the three user-confirmed outcomes. Apply the same tenant keys, common timestamps, and authorization rules as above. Definitions and cohort windows live in the PRD.

| Table | Columns beyond common fields | Constraints and indexes |
|---|---|---|
| `baseline_samples` | `id T PK`, `user_id T FK users`, `task_kind T`, `goal T`, `workload_units I`, `active_seconds I`, `sampled_at I`, `notes T?` | Positive workload and seconds; index workspace/task_kind/goal; samples are not inferred from AI output |
| `work_sessions` | `id T PK`, `user_id T FK users`, `enrollment_id T? FK enrollments`, `task_kind T`, `goal T`, `workload_units I`, `status T`, `correction_seconds I DEFAULT 0`, `correction_reason T?` | Status running/paused/finished; one running session per workspace/user; corrected total cannot be negative |
| `work_segments` | `id T PK`, `session_id T FK work_sessions`, `started_at I`, `ended_at I?` | One open segment/session; end greater than or equal to start; pauses close segments |
| `qualification_rubrics` | `id T PK`, `campaign_id T FK campaigns`, `version I`, `criteria_json J`, `confirmed_by T FK users` | Immutable; unique workspace/campaign/version; changed criteria create new version |
| `reply_qualifications` | `id T PK`, `conversation_message_id T FK conversation_messages`, `enrollment_id T FK enrollments`, `rubric_id T FK qualification_rubrics`, `qualified I`, `reason T`, `reviewer_user_id T FK users`, `supersedes_id T? FK reply_qualifications` | Append-only decisions; index workspace/enrollment/created_at; latest decision wins; campaign/rubric and lead/message consistency validated |
| `meetings` | `id T PK`, `lead_id T FK leads`, `enrollment_id T FK enrollments`, `evidence_message_id T? FK conversation_messages`, `evidence_note T?`, `starts_at I`, `timezone T`, `booked_at I`, `status T`, `kind T`, `recorded_by T FK users` | Status scheduled/held/canceled/no_show; kind sales/client/interview; evidence required; index workspace/enrollment/booked_at; reschedules update same meeting with audit |

Work-session records are task-level measurements, not employee surveillance. Report aggregate time metrics by default; users see and correct their own raw sessions. Manager visibility into individual time logs is not included without an explicit product decision. Outcome tables are included in workspace export and deletion rules.

## Relationships

```mermaid
erDiagram
  USERS ||--o{ MEMBERSHIPS : joins
  WORKSPACES ||--o{ MEMBERSHIPS : contains
  WORKSPACES ||--o{ LEADS : owns
  LEADS ||--o{ CONTACT_ENDPOINTS : has
  CAMPAIGNS ||--o{ ENROLLMENTS : contains
  LEADS ||--o{ ENROLLMENTS : enters
  ENROLLMENTS ||--o{ MESSAGE_VERSIONS : drafts
  MESSAGE_VERSIONS ||--o{ SCHEDULE_VERSIONS : schedules
  SCHEDULE_VERSIONS ||--o{ APPROVALS : reviewed
  APPROVALS ||--o| SCHEDULED_JOBS : authorizes
  SCHEDULED_JOBS ||--o{ SEND_ATTEMPTS : executes
  LEADS ||--o{ CONVERSATIONS : participates
  CONVERSATIONS ||--o{ CONVERSATION_MESSAGES : contains
```

## Ownership and permission matrix

| Operation | Owner/admin | Manager | Member | Viewer |
|---|---|---|---|---|
| Workspace settings and membership | Yes | No | No | No |
| Read workspace contacts/content | Yes | Yes | Yes | Yes |
| Create/edit leads and drafts | Yes | Yes | Yes | No |
| Approve outreach | Subject to policy | Subject to policy | Only self-approval policy | No |
| Connect/disconnect mailbox | Yes; owner consent needed | No by default | No by default | No |
| Pause/suppress outreach | Yes | Yes | Yes for assigned work | No |
| Export all workspace data | Yes | No by default | No | No |
| Delete workspace | Owner only | No | No | No |

Every automated action uses a service identity plus a workspace, original human approval, and current policy. Service identity is not permission to ignore suppression or send unapproved content. Proposed team sharing assumes members may see workspace campaigns; private per-team partitions are deferred.

## State and concurrency rules

```mermaid
stateDiagram-v2
  [*] --> scheduled: approved snapshot
  scheduled --> manual_due: manual action time
  scheduled --> executing: atomic claim and checks
  scheduled --> paused: user or policy
  scheduled --> blocked: missing eligibility
  executing --> sent: provider accepted
  executing --> uncertain: ambiguous submission
  executing --> failed: definite failure
  manual_due --> manually_completed: user reports action
  paused --> scheduled: renewed valid approval
  blocked --> scheduled: renewed valid approval
  uncertain --> sent: reconciled
  uncertain --> canceled: operator closes
```

Approval revocation and unsent job cancellation occur in one D1 batch. Job claims use `UPDATE ... WHERE status = 'scheduled' AND revision = ? ... RETURNING ...`. Before external submission, record a durable attempt; after submission starts, an expired lease never authorizes a second send. A crash before the exact external outcome is recorded becomes reconciliation work. No external transaction can atomically combine D1 and Gmail.

Partial unique indexes prevent two active attempts for one job; completed accepted attempts also block a fresh send. Record stage changes in audit alongside state mutation. Apply optimistic concurrency to edits so two reviewers cannot approve different versions unknowingly.

## Deletion, retention, and migration

Soft-delete workspace first, stop jobs, disconnect mailbox, then purge tenant content in bounded batches. Proposed retention choices in TRD remain unconfirmed; archive does not mean delete. Suppression records require an explicit retention decision so deletion does not unintentionally restart outreach. Avoid cross-tenant cascading foreign keys.

Identity deletion revokes sessions and memberships; historical audit may retain pseudonymous actor IDs according to confirmed retention. Keep audit actor references nullable or use a dedicated tombstone procedure to prevent invalid references.

Migration order: identity, workspaces/membership/policies, contacts/evidence, campaigns, mailboxes/AI, immutable messages/schedules/approvals, jobs/attempts, conversations, suppression/usage/audit. Cyclic job/schedule references need a staged migration with nullable predecessor references; verify foreign keys after each stage. Test against actual D1 behavior, not only a generic SQLite mock.

Schema acceptance: cross-workspace foreign keys rejected; duplicate submissions blocked; failed batch rolls back; opt-out blocks due work; stale approvals cannot execute; quota reservations remain consistent under concurrency; deletion leaves no active jobs or accessible credentials.
