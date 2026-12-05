import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "./identity";

const routes = new Hono<AppEnv>();
const base = "/api/workspaces/:workspace";
const decision = z.strictObject({
  revision: z.number().int().positive(),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
const bulk = z.strictObject({
  items: z
    .array(decision.extend({ id: z.string().min(1).max(100) }))
    .min(1)
    .max(25),
});
const select = `SELECT m.revision,m.planned_at,m.author_user_id,v.snapshot FROM messages m
 JOIN message_versions v ON v.workspace_id=m.workspace_id AND v.message_id=m.id AND v.revision=m.revision
 WHERE m.workspace_id=? AND m.id=?`;
async function current(db: D1Database, w: string, id: string) {
  const row = await db
    .prepare(select)
    .bind(w, id)
    .first<{
      revision: number;
      planned_at: string;
      author_user_id: string | null;
      snapshot: string;
    }>();
  if (!row) return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(
      JSON.stringify([w, id, row.revision, row.snapshot]),
    ),
  );
  return {
    ...row,
    hash: Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join(""),
  };
}
routes.get(`${base}/messages/:id/review`, async (c) => {
  const row = await current(c.env.DB, c.var.workspaceId, c.req.param("id"));
  return row
    ? c.json({
        revision: row.revision,
        hash: row.hash,
        snapshot: JSON.parse(row.snapshot),
      })
    : c.json({ code: "NOT_FOUND" }, 404);
});
async function approve(
  db: D1Database,
  w: string,
  actor: string,
  id: string,
  input: z.infer<typeof decision>,
) {
  const row = await current(db, w, id);
  if (!row) return { code: "NOT_FOUND", status: 404 } as const;
  if (row.revision !== input.revision || row.hash !== input.hash)
    return { code: "STALE_REVIEW", status: 409 } as const;
  if (
    /\{\{|\}\}/.test(row.snapshot) ||
    Date.parse(row.planned_at) <= Date.now()
  )
    return { code: "INVALID_DRAFT", status: 400 } as const;
  const at = new Date().toISOString();
  const result = await db
    .prepare(
      `INSERT INTO approvals(workspace_id,message_id,revision,hash,approver_id,policy_version,approved_at)
 SELECT m.workspace_id,m.id,m.revision,?,a.user_id,p.version,? FROM messages m
 JOIN memberships a ON a.workspace_id=m.workspace_id AND a.user_id=? AND a.status='active'
 JOIN approval_policies p ON p.workspace_id=m.workspace_id
 JOIN workspaces w ON w.id=m.workspace_id
 LEFT JOIN enrollments e ON e.workspace_id=m.workspace_id AND e.id=m.enrollment_id
 LEFT JOIN campaigns c ON c.workspace_id=e.workspace_id AND c.id=e.campaign_id
 WHERE m.workspace_id=? AND m.id=? AND m.revision=? AND m.planned_at>? AND m.author_user_id IS NOT NULL
 AND p.version=(SELECT max(version) FROM approval_policies WHERE workspace_id=m.workspace_id)
 AND ((w.mode='individual' AND p.mode='self_or_manager' AND a.role='owner' AND a.user_id=m.author_user_id)
 OR (w.mode='company' AND a.user_id!=m.author_user_id AND (a.role IN ('owner','admin') OR (a.role='manager' AND c.owner_user_id=a.user_id))))
 ON CONFLICT DO NOTHING`,
    )
    .bind(row.hash, at, actor, w, id, row.revision, at)
    .run();
  if (result.meta.changes) return { code: "APPROVED", status: 200 } as const;
  const existing = await db
    .prepare(
      "SELECT 1 FROM approvals WHERE workspace_id=? AND message_id=? AND revision=? AND approver_id=? AND hash=? AND revoked_at IS NULL",
    )
    .bind(w, id, row.revision, actor, row.hash)
    .first();
  return existing
    ? ({ code: "APPROVED", status: 200 } as const)
    : ({ code: "REVIEW_DENIED", status: 403 } as const);
}
routes.post(`${base}/messages/:id/approve`, async (c, next) => {
  if (!c.var.identity) return next();
  const input = decision.safeParse(await c.req.json());
  if (!input.success)
    return c.json(
      { code: "VALIDATION", message: "Supply the reviewed revision and hash." },
      400,
    );
  const result = await approve(
    c.env.DB,
    c.var.workspaceId,
    c.var.identity.id,
    c.req.param("id"),
    input.data,
  );
  return c.json(
    { approved: result.status === 200, code: result.code, sending: false },
    result.status,
  );
});
routes.post(base + "/reviews/bulk", async (c) => {
  if (!c.var.identity) return c.json({ code: "FORBIDDEN" }, 403);
  const input = bulk.safeParse(await c.req.json());
  if (!input.success) return c.json({ code: "VALIDATION" }, 400);
  const items = [];
  for (const { id, ...item } of input.data.items)
    items.push({
      id,
      ...(await approve(
        c.env.DB,
        c.var.workspaceId,
        c.var.identity.id,
        id,
        item,
      )),
    });
  return c.json({ items });
});
export default routes;
