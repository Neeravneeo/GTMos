import review from "./review";
import campaigns from "./campaigns";
import contactRoutes from "./contact-facts";
import importRoutes from "./imports";
import workspaceRoutes from "./workspaces";
import { resolveSession } from "./session";
import { Hono } from "hono";
import { z } from "zod";
import { draftSchema, leadSchema } from "./validation";
import { type AppEnv, withIdentity } from "./identity";
const app = new Hono<AppEnv>();
app.use("/api/*", async (c, next) => {
  if (
    !["GET", "HEAD"].includes(c.req.method) &&
    !c.req.header("Content-Type")?.startsWith("application/json")
  )
    return c.json(
      { code: "INVALID_CONTENT_TYPE", message: "Use application/json." },
      415,
    );
  if (Number(c.req.header("Content-Length") || 0) > 20000)
    return c.json({ code: "TOO_LARGE", message: "Request is too large." }, 413);
  await next();
});
const handleError: import("hono").ErrorHandler<AppEnv> = (e, c) =>
  c.json(
    {
      code: "REQUEST_FAILED",
      message:
        e instanceof SyntaxError
          ? "Invalid JSON request."
          : "The request could not be completed. Check local database setup.",
      requestId: crypto.randomUUID(),
    },
    e instanceof SyntaxError ? 400 : 500,
  );
app.onError(handleError);
app.route("/", review);
app.route("/", campaigns);
app.route("/", contactRoutes);
app.route("/", importRoutes);
app.route("/", workspaceRoutes);
const base = "/api/workspaces/:workspace";
app.get(`${base}/leads`, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT * FROM leads WHERE workspace_id=? ORDER BY created_at DESC,id",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
app.post(`${base}/leads`, async (c) => {
  const parsed = leadSchema.safeParse(await c.req.json());
  if (!parsed.success)
    return c.json(
      {
        code: "VALIDATION",
        message: parsed.error.issues.map((x) => x.message).join("; "),
      },
      400,
    );
  const lead = {
    ...parsed.data,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  await c.env.DB.prepare(
    "INSERT INTO leads(workspace_id,id,name,company,email,linkedin,created_at) VALUES(?,?,?,?,?,?,?)",
  )
    .bind(
      c.var.workspaceId,
      lead.id,
      lead.name,
      lead.company,
      lead.email,
      lead.linkedin,
      lead.created_at,
    )
    .run();
  return c.json(lead, 201);
});
app.get(`${base}/messages`, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT m.*,l.name,l.company FROM messages m JOIN leads l ON l.workspace_id=m.workspace_id AND l.id=m.lead_id WHERE m.workspace_id=? ORDER BY m.rowid DESC",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
app.get(`${base}/schedule`, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT * FROM messages WHERE workspace_id=? AND approved_revision=revision ORDER BY planned_at",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
app.get(`${base}/activity`, async (c) =>
  c.json(
    (
      await c.env.DB.prepare(
        "SELECT * FROM activity WHERE workspace_id=? ORDER BY id DESC LIMIT 100",
      )
        .bind(c.var.workspaceId)
        .all()
    ).results,
  ),
);
app.get(`${base}/connections`, (c) =>
  c.json({
    gmail: {
      connected: false,
      reason:
        "Google OAuth and a verified mailbox are required. Sending is not implemented.",
    },
    ai: {
      connected: false,
      reason:
        "Workers AI binding and model evaluation are required. Write drafts manually.",
    },
    linkedin: {
      connected: false,
      reason:
        "Manual planning only. No scraping, synchronization, or messaging access.",
    },
  }),
);
for (const method of ["post", "put"] as const)
  app[method](
    `${base}/messages${method === "put" ? "/:id" : ""}`,
    async (c) => {
      const parsed = draftSchema.safeParse(await c.req.json());
      if (!parsed.success)
        return c.json(
          {
            code: "VALIDATION",
            message: parsed.error.issues.map((x) => x.message).join("; "),
          },
          400,
        );
      const d = parsed.data;
      if (method === "put" && d.enrollment_id)
        return c.json(
          {
            code: "VALIDATION",
            message: "Enrollment and step are assigned only on creation.",
          },
          400,
        );
      const lead = await c.env.DB.prepare(
        "SELECT * FROM leads WHERE workspace_id=? AND id=?",
      )
        .bind(c.var.workspaceId, d.lead_id)
        .first<{ email: string; linkedin: string }>();
      if (!lead)
        return c.json({ code: "NOT_FOUND", message: "Lead not found." }, 404);
      const recipient = d.channel === "email" ? lead.email : lead.linkedin;
      if (!recipient)
        return c.json(
          {
            code: "VALIDATION",
            message: `Lead has no ${d.channel === "email" ? "email" : "LinkedIn profile"}.`,
          },
          400,
        );
      const id = method === "post" ? crypto.randomUUID() : c.req.param("id")!;
      const actor = c.var.identity?.id ?? "local-demo";
      if (method === "post") {
        const row = await c.env.DB.prepare(
          `INSERT INTO messages(workspace_id,id,lead_id,sender,recipient,channel,subject,body,planned_at,timezone,local_time,author_user_id,enrollment_id,step_no)
           SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ? IS NULL OR EXISTS
             (SELECT 1 FROM enrollments WHERE workspace_id=? AND id=? AND lead_id=?)
           ON CONFLICT(workspace_id,enrollment_id,step_no) DO NOTHING RETURNING id`,
        )
          .bind(
            c.var.workspaceId,
            id,
            d.lead_id,
            d.sender,
            recipient,
            d.channel,
            d.subject,
            d.body,
            d.planned_at,
            d.timezone,
            d.local_time,
            actor,
            d.enrollment_id ?? null,
            d.step_no ?? null,
            d.enrollment_id ?? null,
            c.var.workspaceId,
            d.enrollment_id ?? null,
            d.lead_id,
          )
          .first();
        if (!row)
          return c.json(
            {
              code: "CONFLICT",
              message: "Enrollment is unavailable or the step already exists.",
            },
            409,
          );
      } else {
        if (!d.revision)
          return c.json(
            { code: "VALIDATION", message: "Current revision is required." },
            400,
          );
        const result = await c.env.DB.prepare(
          "UPDATE messages SET author_user_id=?,lead_id=?,sender=?,recipient=?,channel=?,subject=?,body=?,planned_at=?,timezone=?,local_time=?,revision=revision+1,approved_revision=NULL,approved_at=NULL WHERE workspace_id=? AND id=? AND revision=? AND (enrollment_id IS NULL OR lead_id=?)",
        )
          .bind(
            actor,
            d.lead_id,
            d.sender,
            recipient,
            d.channel,
            d.subject,
            d.body,
            d.planned_at,
            d.timezone,
            d.local_time,
            c.var.workspaceId,
            id,
            d.revision,
            d.lead_id,
          )
          .run();
        if (!result.meta.changes) {
          const exists = await c.env.DB.prepare(
            "SELECT id FROM messages WHERE workspace_id=? AND id=?",
          )
            .bind(c.var.workspaceId, id)
            .first();
          return c.json(
            {
              code: exists ? "CONFLICT" : "NOT_FOUND",
              message: exists
                ? "This draft changed. Reload the latest revision before editing."
                : "Message not found.",
            },
            exists ? 409 : 404,
          );
        }
      }
      return c.json(
        await c.env.DB.prepare(
          "SELECT * FROM messages WHERE workspace_id=? AND id=?",
        )
          .bind(c.var.workspaceId, id)
          .first(),
        method === "post" ? 201 : 200,
      );
    },
  );
app.post(`${base}/messages/:id/approve`, async (c) => {
  if (c.var.identity)
    return c.json(
      {
        code: "FORBIDDEN",
        message: "Workspace approval policy is unavailable.",
      },
      403,
    );
  const parsed = z
    .object({ revision: z.number().int().positive() })
    .strict()
    .safeParse(await c.req.json());
  if (!parsed.success)
    return c.json(
      { code: "VALIDATION", message: "Current revision is required." },
      400,
    );
  const row = await c.env.DB.prepare(
    "SELECT * FROM messages WHERE workspace_id=? AND id=?",
  )
    .bind(c.var.workspaceId, c.req.param("id"))
    .first<{
      revision: number;
      planned_at: string;
      approved_revision: number | null;
    }>();
  if (!row)
    return c.json({ code: "NOT_FOUND", message: "Message not found." }, 404);
  if (row.revision !== parsed.data.revision)
    return c.json(
      {
        code: "CONFLICT",
        message: "This draft changed. Reload and review the latest revision.",
      },
      409,
    );
  if (new Date(row.planned_at).getTime() <= Date.now())
    return c.json(
      { code: "VALIDATION", message: "Choose a future date before approval." },
      400,
    );
  const result = await c.env.DB.prepare(
    "UPDATE messages SET approved_revision=revision,approved_at=? WHERE workspace_id=? AND id=? AND revision=? AND planned_at>?",
  )
    .bind(
      new Date().toISOString(),
      c.var.workspaceId,
      c.req.param("id"),
      parsed.data.revision,
      new Date().toISOString(),
    )
    .run();
  if (!result.meta.changes)
    return c.json(
      {
        code: "CONFLICT",
        message: "Draft changed or its date elapsed. Reload and review.",
      },
      409,
    );
  return c.json({ approved: true, sending: false });
});
app.all("/api/*", (c) =>
  c.json(
    {
      code: "NOT_FOUND",
      message: "API route not found. Sending is not available.",
    },
    404,
  ),
);
app.get("*", (c) => c.env.ASSETS.fetch(c.req.raw));
export function createApp(
  resolveIdentity?: Parameters<typeof withIdentity>[1],
) {
  return withIdentity(app, resolveIdentity).onError(handleError);
}
export default createApp(resolveSession);
