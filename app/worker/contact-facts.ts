import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "./identity";

const routes = new Hono<AppEnv>();
const root = "/api/workspaces/:workspace";
const detail = `SELECT l.*,p.job_title,p.notes,p.account_id FROM leads l JOIN lead_profiles p
  ON p.workspace_id=l.workspace_id AND p.lead_id=l.id WHERE l.workspace_id=? AND l.id=?`;
routes.get(root + "/leads/:id", async (c) => {
  const lead = await c.env.DB.prepare(detail)
    .bind(c.var.workspaceId, c.req.param("id"))
    .first();
  return lead
    ? c.json(lead)
    : c.json({ code: "NOT_FOUND", message: "Lead not found." }, 404);
});
routes.get(root + "/accounts", async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,name FROM accounts WHERE workspace_id=? ORDER BY name COLLATE NOCASE,id",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
routes.patch(root + "/leads/:id", async (c) => {
  const input = z
    .strictObject({
      job_title: z.string().trim().max(160).optional(),
      notes: z.string().trim().max(2000).optional(),
    })
    .refine((x) => Object.keys(x).length > 0)
    .safeParse(await c.req.json());
  if (!input.success)
    return c.json(
      { code: "VALIDATION", message: "Supply job_title or notes." },
      400,
    );
  const profile = await c.env.DB.prepare(
    "UPDATE lead_profiles SET job_title=coalesce(?,job_title),notes=coalesce(?,notes) WHERE workspace_id=? AND lead_id=? RETURNING lead_id,job_title,notes",
  )
    .bind(
      input.data.job_title ?? null,
      input.data.notes ?? null,
      c.var.workspaceId,
      c.req.param("id"),
    )
    .first();
  return profile
    ? c.json(profile)
    : c.json({ code: "NOT_FOUND", message: "Lead not found." }, 404);
});

const short = z.string().trim().min(1).max(1000);
const list = z.array(short).max(20);
const link = z.url({ protocol: /^https$/ }).max(500);
const facts = z.strictObject({
  service_offer: short.optional(),
  buyer_problem: short.optional(),
  delivery_scope: short.optional(),
  proof_points: z
    .array(
      z.strictObject({
        claim: short,
        source_url: link,
        confirmed: z.literal(true),
      }),
    )
    .max(20)
    .optional(),
  portfolio_urls: z.array(link).max(20).optional(),
  target_company_criteria: list.optional(),
  buyer_roles: list.optional(),
  geographies: list.optional(),
  exclusions: list.optional(),
  desired_next_step: short.optional(),
});
routes.get(root + "/offer-facts", async (c) => {
  const row = await c.env.DB.prepare(
    "SELECT version,facts_json,confirmed_at FROM workspace_fact_versions WHERE workspace_id=? ORDER BY version DESC LIMIT 1",
  )
    .bind(c.var.workspaceId)
    .first<{ version: number; facts_json: string; confirmed_at: string }>();
  return c.json(
    row
      ? {
          version: row.version,
          facts: JSON.parse(row.facts_json),
          confirmed_at: row.confirmed_at,
        }
      : { version: 0, facts: {} },
  );
});
routes.put(root + "/offer-facts", async (c) => {
  const input = z
    .strictObject({ version: z.number().int().nonnegative(), facts })
    .safeParse(await c.req.json());
  if (!input.success)
    return c.json({ code: "VALIDATION", message: "Invalid offer facts." }, 400);
  const w = c.var.workspaceId,
    actor = c.var.identity?.id ?? "local-demo";
  if (
    c.var.identity &&
    !(await c.env.DB.prepare(
      "SELECT 1 FROM memberships WHERE workspace_id=? AND user_id=? AND status='active' AND role IN ('owner','admin')",
    )
      .bind(w, actor)
      .first())
  )
    return c.json(
      { code: "FORBIDDEN", message: "Workspace administration is required." },
      403,
    );
  const version = input.data.version + 1;
  const saved = await c.env.DB.prepare(
    `INSERT INTO workspace_fact_versions SELECT ?,?,?,?,?
      WHERE (SELECT coalesce(max(version),0) FROM workspace_fact_versions WHERE workspace_id=?)=?`,
  )
    .bind(
      w,
      version,
      JSON.stringify(input.data.facts),
      actor,
      new Date().toISOString(),
      w,
      input.data.version,
    )
    .run();
  return saved.meta.changes
    ? c.json({ version, facts: input.data.facts })
    : c.json({ code: "CONFLICT", message: "Reload current offer facts." }, 409);
});
export default routes;
