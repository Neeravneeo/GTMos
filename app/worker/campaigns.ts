import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "./identity";

const routes = new Hono<AppEnv>();
const base = "/api/workspaces/:workspace/campaigns";
routes.get(base, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT * FROM campaigns WHERE workspace_id=? ORDER BY created_at,id",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
routes.post(base, async (c) => {
  const parsed = z
    .strictObject({
      name: z.string().trim().min(1).max(160),
      goal: z.string().trim().min(1).max(500),
    })
    .safeParse(await c.req.json());
  if (!parsed.success)
    return c.json(
      { code: "VALIDATION", message: "Supply a campaign name and goal." },
      400,
    );
  const saved = await c.env.DB.prepare(
    `INSERT INTO campaigns(workspace_id,id,name,goal,owner_user_id,fact_version,strategy_json)
     SELECT ?,?,?,?,?,f.version,coalesce(f.facts_json,'{}') FROM (SELECT 1)
     LEFT JOIN workspace_fact_versions f ON f.workspace_id=?
     ORDER BY f.version DESC LIMIT 1 RETURNING *`,
  )
    .bind(
      c.var.workspaceId,
      crypto.randomUUID(),
      parsed.data.name,
      parsed.data.goal,
      c.var.identity?.id ?? "local-demo",
      c.var.workspaceId,
    )
    .first();
  return c.json(saved, 201);
});
routes.post(base + "/:campaign/enrollments", async (c) => {
  const parsed = z
    .strictObject({ lead_id: z.string().min(1).max(100) })
    .safeParse(await c.req.json());
  if (!parsed.success)
    return c.json({ code: "VALIDATION", message: "Supply a lead ID." }, 400);
  const w = c.var.workspaceId,
    campaign = c.req.param("campaign"),
    lead = parsed.data.lead_id;
  const row = await c.env.DB.prepare(
    `INSERT INTO enrollments(workspace_id,id,campaign_id,lead_id,owner_user_id)
     SELECT c.workspace_id,?,c.id,l.id,? FROM campaigns c JOIN leads l ON l.workspace_id=c.workspace_id
     WHERE c.workspace_id=? AND c.id=? AND l.id=?
     ON CONFLICT(workspace_id,campaign_id,lead_id) DO NOTHING RETURNING *`,
  )
    .bind(
      crypto.randomUUID(),
      c.var.identity?.id ?? "local-demo",
      w,
      campaign,
      lead,
    )
    .first();
  if (row) return c.json(row, 201);
  const existing = await c.env.DB.prepare(
    "SELECT * FROM enrollments WHERE workspace_id=? AND campaign_id=? AND lead_id=?",
  )
    .bind(w, campaign, lead)
    .first();
  return existing
    ? c.json(existing)
    : c.json(
        { code: "NOT_FOUND", message: "Campaign or lead not found." },
        404,
      );
});
routes.get(base + "/:campaign/enrollments", async (c) =>
  c.json((await c.env.DB.prepare(
    "SELECT * FROM enrollments WHERE workspace_id=? AND campaign_id=? ORDER BY id"
  ).bind(c.var.workspaceId,c.req.param("campaign")).all()).results)
);
export default routes;
