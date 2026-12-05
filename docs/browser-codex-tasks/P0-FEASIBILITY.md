# P0 — Identity and provider feasibility

[Task index and PR checklist](README.md)

- [ ] **P0.1 — Confirm the baseline.** From `app/`, run `npm ci`, `npm run db:migrate`, `npm run typecheck`, `npm test`, and `npm run build`. Record the starting commit and any existing failures. Trace `/api/session`, workspace route middleware, and local-demo guard behavior in `app/worker/`.
- [ ] **P0.2 — Prove the identity runtime.** Spike the proposed Google sign-in and D1 session lookup with synthetic data. Verify the Worker runtime, session expiry and revocation, and an indexed membership lookup. Record package choices and evidence. If provider access is missing, separate the locally proven contract from the pending live login test.

## Provider feasibility

These checks can run alongside the identity work.

- [ ] **P0.3 — Gmail feasibility.** Record Google sign-in and Gmail consent as separate flows. Confirm mail scopes, test-user versus public access requirements, callback setup, revocation behavior, and any verification or assessment that gates rollout. Capture source links and mark each provider check as tested or pending.
- [ ] **P0.4 — Workers AI and budget.** Check the configured model and availability against the pilot limits. Validate a small structured output with synthetic input through a bounded call. Record token and CPU measurements where available, quota behavior, and failure handling.
- [ ] **P0.5 — Runtime budget.** Measure representative session lookup, token encryption, indexed lookup, and one bounded job on approved test resources. Record plan limits, risks, and what requires a cost decision. Keep unavailable measurements open.

### P0.3 evidence and pilot gates

| Check | Evidence or remaining action |
|---|---|
| API capabilities — checked against Google's Gmail v1 discovery document, revision `20261201` | `users.messages.send` accepts `gmail.send`. `users.threads.get` accepts `gmail.readonly` and also lists `gmail.metadata`. Before requesting mailbox contents, test whether headers and labels alone meet the pilot's reply-detection requirements. [Google discovery document](https://github.com/googleapis/google-api-go-client/blob/main/gmail/v1/gmail-api.json) |
| Prototype — tested locally | The existing API suite checks that connections report unavailable and that the send-now route returns 404. The local demo needs no mailbox credentials. |
| Google consent and callback — pending live test | App sign-in uses identity scopes. A signed-in operator separately chooses a mailbox and consents to sending. Request optional read access when enabling reply tracking. Persist the scopes Google actually granted. A denied read scope leaves automatic follow-ups disabled. |
| Disconnect and revocation — pending live test | Disconnect must immediately pause queued work for that mailbox. Revoke the provider grant and remove the stored credentials. If Google later rejects refresh with `invalid_grant`, mark the connection as requiring consent and hold its pending jobs. Reconnecting must recheck mailbox identity and scopes before resuming. |
| Cohort eligibility and rollout — pending owner confirmation | For an external app in Testing, explicitly list the pilot test users. Refresh tokens for external Testing apps requesting Gmail scopes generally expire after seven days. An internal app requires an eligible Google Workspace organization and a cohort within it. For public rollout, plan for sensitive-scope verification for `gmail.send`, restricted-scope verification for `gmail.readonly`, and a possible security assessment for server-side handling of restricted data. Confirm current requirements and cost for the actual scopes and cohort before launch. |

**Callback setup for P4.** Enable the Gmail API in the test project. Register an exact HTTPS redirect URI dedicated to mailbox connection. Configure the OAuth web client through Worker secrets and request offline access for the connector. Bind single-use OAuth state to the initiating operator and workspace. At callback, validate state, recheck mailbox-management permission, and confirm the selected mailbox and granted scopes before storing an encrypted refresh token. Keep the app-login callback and its token storage independent. [Google web-server OAuth flow](https://developers.google.com/identity/protocols/oauth2/web-server)

**Evidence needed to close the live checks.** On a designated test mailbox, record the granted scope names, partial-consent behavior, refresh outcome, and connection state after revocation. Record whether other grants for the same client/project are affected by disconnect. A live rehearsal needs an approved test project, registered callback and authorized test mailbox. No provider tokens or mailbox contents belong in the evidence. Google’s developer documentation host returned a proxy 403 during this review. Scope classifications and policy exceptions require a current check before rollout. [Gmail scope classifications](https://developers.google.com/workspace/gmail/api/auth/scopes) · [Refresh token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)

### P0.4 Workers AI feasibility

The prototype has no AI binding. The TRD proposes `@cf/meta/llama-3.1-8b-instruct-fp8-fast` for extraction. Cloudflare prices that model but omits it from the published JSON Mode support list. The isolated probe uses the listed 8B variant `@cf/meta/llama-3.1-8b-instruct`. Confirm account availability and output before selecting a production model. [JSON Mode support](https://developers.cloudflare.com/workers-ai/features/json-mode/)

From `app/`, run `node scripts/check-ai-feasibility.mjs --self-test`. Offline fixtures passed for structured output, incorrect facts, HTTP 429, and failed inference. For a live rehearsal, verify remaining free allocation in the approved test account, supply its `CLOUDFLARE_ACCOUNT_ID` and Workers AI token via `CLOUDFLARE_API_TOKEN`, then run with `--live`. Each invocation submits one fixed synthetic sentence, caps generation at 32 tokens, times out after 20 seconds, and makes no retries. Check the account dashboard for usage after a timeout before running again.

Cloudflare publishes 10,000 free neurons per account per day. The probe model is priced at 25,608 neurons per million input tokens and 75,147 per million output tokens. At those rates 32 generated tokens consume about 2.40 neurons plus input usage. A paid account can incur overages once the shared allowance is exhausted. [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

The live command stopped before inference because the account ID and token were absent. Actual output quality, token counts, neuron usage, and account quota responses remain unmeasured. The REST probe runs outside a Worker, so Worker CPU measurement requires a separate runtime check.

### P0.5 local runtime measurements

From app/, build the Worker and run `node scripts/check-session-runtime.mjs --measure`. Local elapsed milliseconds on 2026-12-05, 20 sequential observations after one warmup per operation:

| Operation | Median | p95 |
|---|---:|---:|
| Signed session API through the bundled Worker | 4.07 | 6.01 |
| Indexed membership lookup through local D1 | 5.96 | 8.15 |
| Synthetic token AES-GCM encryption and decryption via Node WebCrypto | 0.15 | 0.30 |
| Single-row claim on a disposable local job table | 4.61 | 5.30 |

Times include local scheduling and binding overhead. The job fixture measures a database operation only. Confirm the account's CPU limit, remote D1 rows read/written and invocation CPU via staging telemetry before comparing against the planned 10 ms free-tier CPU budget or authorizing a paid tier. No remote resources were provisioned.
