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

The Worker accepts a server-side identity resolver. Synthetic tests supply a resolver explicitly and use real local D1 bindings to verify the session contract, role checks, and isolation across two workspace IDs. The default Worker has no configured resolver and returns 401 outside the loopback demo. Fixture headers have no effect in that entry point.

P0 still needs the pinned Better Auth and Drizzle D1 adapter schema, session-cookie lifecycle tests in Workers, and CPU measurements. End-to-end Google identity verification needs a Google OAuth web client with the exact test callback URL registered, a secure Better Auth secret configured in the test environment, and an authorized synthetic test account. A Google API service credential does not provide that browser OAuth flow. Once the adapter schema is pinned, link membership user IDs to the verified provider-backed user table and add invitation and membership management. Gmail, Workers AI, and deployment remain separate pilot gates.
