import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "./identity";

const role = z.enum(["owner", "admin", "manager", "member", "viewer"]);
const modes = z.enum(["individual", "company"]);
const workspaceInput = z.strictObject({
  name: z.string().trim().min(1).max(120),
  mode: modes,
  timezone: z
    .string()
    .max(100)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return !!value;
      } catch {
        return false;
      }
    }),
});
const forbidden = {
  code: "FORBIDDEN",
  message: "Workspace permission required.",
};
const invalid = { code: "VALIDATION", message: "Invalid workspace request." };
const routes = new Hono<AppEnv>();
const root = "/api/workspaces/:workspace";

async function hash(token: string) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}

routes.post("/api/workspaces", async (c) => {
  const actor = c.var.identity;
  if (!actor || c.req.header("Origin") !== new URL(c.req.url).origin)
    return c.json(forbidden, 403);
  const data = workspaceInput.safeParse(await c.req.json());
  if (!data.success) return c.json(invalid, 400);
  const { name, mode, timezone } = data.data;
  const id = crypto.randomUUID();
  await c.env.DB.batch([
    c.env.DB.prepare(
      "INSERT INTO workspaces(id,name,mode,timezone) VALUES(?,?,?,?)",
    ).bind(id, name, mode, timezone),
    c.env.DB.prepare(
      "INSERT INTO memberships VALUES(?,?,'owner','active')",
    ).bind(id, actor.id),
  ]);
  return c.json({ id, name, mode, timezone, role: "owner" }, 201);
});

routes.get(root, async (c) => {
  const workspace = await c.env.DB.prepare(
    "SELECT id,name,mode,timezone FROM workspaces WHERE id=?",
  )
    .bind(c.var.workspaceId)
    .first();
  return c.json(workspace);
});

routes.post(root + "/invitations", async (c) => {
  const actor = c.var.identity;
  if (!actor) return c.json(forbidden, 403);
  const parsed = z
    .strictObject({ email: z.email().max(254), role: role.exclude(["owner"]) })
    .safeParse(await c.req.json());
  if (!parsed.success) return c.json(invalid, 400);
  const token = crypto.randomUUID(),
    expiresAt = Date.now() + 7 * 86400000;
  const result = await c.env.DB.prepare(
    `INSERT INTO invitations(token_hash,workspace_id,email,role,invited_by,expires_at)
    SELECT ?,w.id,?,?,m.user_id,? FROM workspaces w JOIN memberships m ON w.id=m.workspace_id
    WHERE w.id=? AND w.mode='company' AND m.user_id=? AND m.status='active' AND (m.role='owner' OR (m.role='admin' AND ?<>'admin'))`,
  )
    .bind(
      await hash(token),
      parsed.data.email,
      parsed.data.role,
      expiresAt,
      c.var.workspaceId,
      actor.id,
      parsed.data.role,
    )
    .run();
  if (!result.meta.changes) return c.json(forbidden, 403);
  return c.json({ token, expiresAt }, 201);
});

routes.post("/api/invitations/accept", async (c) => {
  const actor = c.var.identity;
  if (!actor || c.req.header("Origin") !== new URL(c.req.url).origin)
    return c.json(forbidden, 403);
  const data = z
    .strictObject({ token: z.uuid() })
    .safeParse(await c.req.json());
  if (!data.success) return c.json(invalid, 400);
  const row = await c.env.DB.prepare(
    `UPDATE invitations SET accepted_by=?
    WHERE token_hash=? AND accepted_by IS NULL AND expires_at>?
    AND email=(SELECT email FROM auth_users WHERE id=? AND email_verified=1)
    AND EXISTS (SELECT 1 FROM memberships WHERE workspace_id=invitations.workspace_id AND user_id=invited_by AND role IN ('owner','admin') AND status='active')
    RETURNING workspace_id`,
  )
    .bind(actor.id, await hash(data.data.token), Date.now(), actor.id)
    .first();
  if (!row)
    return c.json(
      { code: "INVITATION_UNAVAILABLE", message: "Invitation unavailable." },
      403,
    );
  return c.json(row);
});

routes.patch(root + "/members/:user", async (c) => {
  const actor = c.var.identity;
  if (!actor) return c.json(forbidden, 403);
  const parsed = z
    .strictObject({ role, status: z.enum(["active", "revoked"]) })
    .safeParse(await c.req.json());
  if (!parsed.success) return c.json(invalid, 400);
  const { role: next, status } = parsed.data;
  const result = await c.env.DB.prepare(
    `UPDATE memberships AS target SET role=?,status=?
    WHERE workspace_id=? AND user_id=? AND EXISTS (
      SELECT 1 FROM memberships actor WHERE actor.workspace_id=target.workspace_id AND actor.user_id=?
      AND actor.status='active' AND (actor.role='owner' OR (actor.role='admin' AND target.role NOT IN ('admin','owner') AND ? NOT IN ('admin','owner'))))
    AND (target.role<>'owner' OR target.status<>'active' OR (?='owner' AND ?='active') OR EXISTS (
      SELECT 1 FROM memberships other WHERE other.workspace_id=target.workspace_id AND other.user_id<>target.user_id
      AND other.role='owner' AND other.status='active'))`,
  )
    .bind(
      next,
      status,
      c.var.workspaceId,
      c.req.param("user"),
      actor.id,
      next,
      next,
      status,
    )
    .run();
  if (!result.meta.changes) return c.json(forbidden, 403);
  return c.json({ role: next, status });
});
export default routes;
