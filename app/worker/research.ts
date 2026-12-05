import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "./identity";
import { retrieveSource } from "./research-fetch";

const routes = new Hono<AppEnv>();
const base = "/api/workspaces/:workspace/leads/:lead/research";
const reasons = new Set([
  "destination_denied",
  "source_too_large",
  "invalid_response",
  "unsupported_encoding",
  "redirect_limit",
  "source_unavailable",
  "unsupported_type",
  "empty_source",
]);
routes.get(base, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT id,source_url,final_url,checked_at,status,reason,excerpt FROM research_sources WHERE workspace_id=? AND lead_id=? ORDER BY checked_at,id",
      )
        .bind(c.var.workspaceId, c.req.param("lead"))
        .all()
    ).results,
  ),
);
routes.post(base, async (c) => {
  const parsed = z
    .strictObject({
      urls: z
        .array(
          z
            .url({ protocol: /^https$/ })
            .max(2048)
            .refine((raw) => {
              const u = URL.parse(raw);
              return !!u && !u.username && !u.password;
            }),
        )
        .min(1)
        .max(3),
    })
    .safeParse(await c.req.json());
  if (!parsed.success)
    return c.json(
      { code: "VALIDATION", message: "Supply one to three source URLs." },
      400,
    );
  const db = c.env.DB,
    w = c.var.workspaceId,
    lead = c.req.param("lead");
  if (
    !(await db
      .prepare("SELECT 1 FROM leads WHERE workspace_id=? AND id=?")
      .bind(w, lead)
      .first())
  )
    return c.json({ code: "NOT_FOUND", message: "Lead not found." }, 404);
  const sources = await Promise.all(
    parsed.data.urls.map(async (raw) => {
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let evidence: { final_url: string; excerpt: string } | null = null,
        reason: string | null = null;
      try {
        evidence = await Promise.race([
          retrieveSource(raw, controller.signal),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              controller.abort();
              reject(new Error("timeout"));
            }, 5000);
          }),
        ]);
      } catch (e) {
        reason = controller.signal.aborted
          ? "timeout"
          : e instanceof Error && reasons.has(e.message)
            ? e.message
            : "source_unavailable";
      } finally {
        clearTimeout(timer);
      }
      return {
        id: crypto.randomUUID(),
        source_url: raw,
        final_url: evidence?.final_url ?? null,
        checked_at: new Date().toISOString(),
        status: evidence ? "retrieved" : "unknown",
        reason,
        excerpt: evidence?.excerpt ?? null,
      };
    }),
  );
  await db.batch(
    sources.map((s) =>
      db
        .prepare(
          "INSERT INTO research_sources(workspace_id,lead_id,id,source_url,final_url,checked_at,status,reason,excerpt) VALUES(?,?,?,?,?,?,?,?,?)",
        )
        .bind(
          w,
          lead,
          s.id,
          s.source_url,
          s.final_url,
          s.checked_at,
          s.status,
          s.reason,
          s.excerpt,
        ),
    ),
  );
  const count = sources.filter((s) => s.status === "retrieved").length;
  return c.json(
    {
      status:
        count === sources.length ? "retrieved" : count ? "partial" : "unknown",
      sources,
    },
    201,
  );
});
export default routes;
