# GTM OS — local working prototype

A React/TypeScript interface and Cloudflare Worker/D1 API for adding leads, writing outreach, approving exact saved revisions, and inspecting a **non-sending** schedule. The warm cream/walnut interface follows the supplied ORYZO direction. The database starts empty; the workspace and owner identity are explicitly synthetic local-demo identities. No provider events or outcome metrics are fabricated.

## Run locally

Requires Node.js 22.12+ (verified with Node 24) and npm. No Cloudflare account or paid resources are needed.

```powershell
cd app
npm ci
npm run db:migrate
npm run dev
```

Open http://127.0.0.1:8787. The dev command builds React assets and starts Wrangler bound to loopback, with explicit `LOCAL_DEMO:true`. It does not watch frontend changes: restart `npm run dev` after editing frontend source. Worker changes are watched by Wrangler. Ctrl+C stops the server. Local D1 persists in `.wrangler/state`; restarting the server preserves records. Do not use real secrets or sensitive lead data in this unauthenticated local demo.

The checked-in configuration defaults to `LOCAL_DEMO:false`; production identity is deliberately unavailable. Only loopback API requests with the explicit flag pass the demo guard, with Origin/fetch-metadata checks on requests and JSON-only mutations. Remote/deployed URL hosts are rejected even when the flag is enabled. Wrangler simulates Cloudflare metadata, so colo metadata is not used as a deployment detector. There is no production login, Gmail OAuth, AI invocation, cron or send endpoint. The placeholder D1 ID does not identify a provisioned database. No deploy script is supplied.

## Workflow

1. In Leads, add name, company, and either an email or HTTPS LinkedIn profile.
2. Write a manual draft. Choose sender identity, channel, exact content and a future date. The sender is a planning value, not an authenticated mailbox.
3. Save. Read the final saved version including recipient and UTC time, check the review acknowledgement, and approve.
4. View Schedule. Reload to verify persistence. Approval means **not sent**; past planned times remain labeled as not sent.
5. Revise a saved message or date. Saving increments its revision, clears approval and removes it from the approved schedule. Unsaved changes cannot be approved. Concurrent/stale updates fail with a conflict; reload to review the latest record.

Device timezone is retained together with the selected local time and canonical UTC instant. The UI displays the precise UTC resolution for a daylight-saving overlap; choose a different time if that is not the intended instant. Server validation rejects a local/UTC/timezone mismatch, including nonexistent local times.

## Architecture and scope

- `src/`: five views (Overview, Leads, Review, Schedule, Connections), plain accessible native form controls, responsive navigation and visible focus. No external fonts or imagery required.
- `worker/`: Hono API with strict Zod mutation schemas. Every business query uses server-established workspace authority; body workspace fields are rejected. Composite foreign keys prevent cross-workspace references.
- `migrations/`: local D1 schema. Immutable message snapshots and audit entries are inserted by triggers in the same statement as revisions. A conditional update approves an exact revision. The schedule is a query of currently approved revisions, so no stale job can survive an edit. Content, identities, channel and time are immutable within a revision; no send authorization hash is needed until a sending implementation exists.
- `tests/`: actual Miniflare/D1 API tests and Playwright browser workflow. No network provider mocks presented as successful connections.

The intentionally narrow prototype uses plain SQL, React state and native forms rather than introducing every library proposed for the broader pilot. There is no role management, idempotent create/import protocol, quotas, lead edit/delete, campaign strategy, research, AI generation, reply tracking, or production auth. These are next-step work, not hidden working capabilities. Reloading a conflict discards the local editor selection; reopen the current draft before proceeding.

## Verify

```powershell
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`build` builds Vite assets and uses **Wrangler dry-run only** to bundle the Worker. API tests create isolated ephemeral Miniflare D1 storage. Browser tests run migrations against `.wrangler/e2e`, start a separate loopback Worker on 8788, and stop it when finished. They create uniquely named synthetic leads; they do not modify your normal `.wrangler/state` workspace. Screenshots are under `test-results/`. To test a fresh browser database, move the `.wrangler/e2e` directory aside before running. For first setup it is absent and migrations create it.

Before a connected pilot, implement and prove real Google identity/membership, separate Gmail consent and token encryption, policy-aware hash approval, durable safe sending/reconciliation, suppression and reply checks, AI binding/model evaluation and account budgets. Complete privacy/retention decisions, backup/restore, accessibility review and deployment hardening. Providers currently report their real unavailable state; manual editing remains available.

Cloudflare references: [local development](https://developers.cloudflare.com/workers/local-development/), [local D1](https://developers.cloudflare.com/d1/best-practices/local-development/), [local binding data](https://developers.cloudflare.com/workers/local-development/local-data/).
