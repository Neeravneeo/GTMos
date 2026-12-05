# P1 identity and workspace API

Desktop Codex can use the session response to distinguish the demo, a signed-in user with workspace access, a signed-in user with no memberships, and an unauthenticated request. Antigravity can exercise these states from the identity fixtures in the Worker API suite.

## Session

`GET /api/session` returns HTTP 200 for a trusted, verified application session:

```json
{
  "mode": "authenticated",
  "user": { "id": "user-1", "name": "Synthetic User" },
  "workspaces": [{ "id": "workspace-1", "name": "Example", "role": "member" }]
}
```

The workspace list contains active memberships and may be empty. Use the workspace ID in the existing `/api/workspaces/{workspace}/...` routes. A signed-in user can select any workspace in the list. Always handle access changes from a subsequent API response.

The loopback demo retains its existing shape with `mode: "local-demo"`, a single `workspace`, the display name in `actor`, and a synthetic `sender`. Session and API responses use `Cache-Control: no-store`.

## Membership and permissions

Every workspace route checks active D1 membership for the authenticated user and binds the authorized workspace ID in business queries. The schema admits owner, admin, manager, member, and viewer. Active members in any role may read. Viewers have read-only access. Other roles may create leads and create or edit drafts through same-origin JSON requests. Approval for authenticated workspaces is disabled pending campaign assignment and policy evaluation. The local demo keeps exact-revision approval.

| HTTP status | Code | UI handling |
| --- | --- | --- |
| 401 | `UNAUTHORIZED` | Show the sign-in state. |
| 403 | `FORBIDDEN` | Show access denied or action unavailable. A missing, revoked, unknown, or demo workspace receives the same workspace denial for an authenticated user. |
| 404 | `NOT_FOUND` | Show a missing record inside an authorized workspace. The loopback demo also uses 404 for other workspace IDs. |

## Verification and open gates

The Worker reads a signed Better Auth cookie at the exact HTTPS origin configured in `BETTER_AUTH_URL`. The server requires `BETTER_AUTH_SECRET` and a verified user in D1. Migration 0003 adds the adapter tables. Better Auth 1.7.29 and Drizzle ORM 0.45.4 are pinned. Each request checks D1 session state with cookie caching disabled. Synthetic tests create sessions via the adapter. The local demo requires neither binding.

An expired or revoked session returns 401. Clear the displayed workspace data and show sign-in. If the session remains valid but the selected membership has been revoked, workspace reads return 403. Refresh `GET /api/session` to obtain the current choices. A signed-in user with no active memberships receives an empty list.

From `app/`, run `npm test` for adapter and API checks. Run `npm run build` followed by `node scripts/check-session-runtime.mjs` to exercise the bundled Worker in workerd and rehearse upgrading populated local D1. The rehearsal checks a retained lead, foreign keys, the membership query plan, and session expiry.

## Google sign-in and sign-out

From the configured HTTPS app origin, POST to `/api/auth/google` and navigate the browser to the JSON response's `url`. The Worker fixes the provider, identity scopes, PKCE flow, and return URL. Register `{BETTER_AUTH_URL}/api/auth/callback/google` as the exact Google OAuth web client redirect URI. The callback returns the browser to the app root. Read `GET /api/session` there. A same-origin POST to `/api/auth/sign-out` revokes the session.

Configure `BETTER_AUTH_URL` as the exact HTTPS origin and bind `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` server-side. Incomplete provider configuration returns 503. Sign-in requests email, profile, and openid. The adapter omits Google tokens from stored accounts. Gmail consent is a separate pilot flow.

The local integration test exercises initiation, callback state, a synthetic Google token exchange, session creation, and sign-out against local D1. Live consent still requires the registered OAuth client, approved HTTPS test environment, and an authorized test user. Worker CPU measurements remain open.
