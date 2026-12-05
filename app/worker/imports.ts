import { Hono } from "hono";
import { parse } from "csv-parse/browser/esm/sync";
import { z } from "zod";
import type { AppEnv } from "./identity";
import { leadSchema } from "./validation";

type Lead = z.infer<typeof leadSchema>;
type Row = {
  row: number;
  status: "invalid" | "duplicate" | "ready" | "created";
  reason?: string;
  lead?: Lead;
  id?: string;
};
const fields = ["name", "company", "email", "linkedin"];
export function parseCsv(csv: string): Row[] {
  if (new TextEncoder().encode(csv).length > 16000)
    throw new Error("CSV exceeds 16,000 bytes.");
  let records: string[][];
  try {
    records = parse(csv, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
    });
  } catch {
    throw new Error("Malformed CSV quoting.");
  }
  const header = records.shift()?.map((x) => x.trim().toLowerCase()) ?? [];
  if (
    new Set(header).size !== header.length ||
    !header.includes("name") ||
    !header.includes("company") ||
    !header.some((x) => x === "email" || x === "linkedin") ||
    header.some((x) => !fields.includes(x))
  )
    throw new Error(
      "Use name, company, and email or linkedin. Headers must be unique.",
    );
  if (!records.length || records.length > 100)
    throw new Error("Supply 1 to 100 data rows.");
  const seen = new Set<string>();
  return records.map((values, i) => {
    const row = i + 2;
    if (values.length !== header.length)
      return { row, status: "invalid", reason: "Wrong field count." };
    const data = {
      email: "",
      linkedin: "",
      ...Object.fromEntries(
        header.map((field, j) => [field, values[j].trim()]),
      ),
    };
    const result = leadSchema.safeParse(data);
    if (!result.success)
      return { row, status: "invalid", reason: result.error.issues[0].message };
    const lead = result.data;
    const keys = [lead.email, lead.linkedin]
      .filter(Boolean)
      .map((x) => x.toLowerCase());
    if (keys.some((x) => seen.has(x)))
      return { row, status: "duplicate", reason: "Repeated contact in file." };
    keys.forEach((x) => seen.add(x));
    return { row, status: "ready", lead, id: crypto.randomUUID() };
  });
}

const routes = new Hono<AppEnv>();
const base = "/api/workspaces/:workspace/imports";
// Both queries join json_each as r so preview and apply use the same comparison.
const match = `workspace_id=? AND (
  (email<>'' AND lower(trim(email))=lower(r.value->>'$.lead.email')) OR
  (linkedin<>'' AND lower(trim(linkedin))=lower(r.value->>'$.lead.linkedin')))`;
routes.post(base + "/preview", async (c) => {
  const actor = c.var.identity?.id ?? "local-demo";
  const input = z
    .strictObject({ csv: z.string() })
    .safeParse(await c.req.json());
  if (!input.success)
    return c.json(
      { code: "VALIDATION", message: "Expected a CSV string." },
      400,
    );
  let rows: Row[];
  try {
    rows = parseCsv(input.data.csv);
  } catch (e) {
    return c.json({ code: "VALIDATION", message: (e as Error).message }, 400);
  }
  const db = c.env.DB,
    w = c.var.workspaceId;
  const duplicates = await db
    .prepare(
      `SELECT r.key AS idx FROM json_each(?) r
    WHERE r.value->>'$.status'='ready' AND EXISTS(SELECT 1 FROM leads WHERE ${match})`,
    )
    .bind(JSON.stringify(rows), w)
    .all<{ idx: number }>();
  for (const { idx } of duplicates.results) {
    rows[idx].status = "duplicate";
    rows[idx].reason = "Contact exists in workspace.";
  }
  const id = crypto.randomUUID();
  await db
    .prepare(
      "INSERT INTO lead_imports(workspace_id,id,actor,rows_json,expires_at) VALUES(?,?,?,?,?)",
    )
    .bind(w, id, actor, JSON.stringify(rows), Date.now() + 3600000)
    .run();
  return c.json({ id, rows }, 201);
});

routes.post(base + "/:id/apply", async (c) => {
  const db = c.env.DB,
    w = c.var.workspaceId;
  const ref = [w, c.req.param("id"), c.var.identity?.id ?? "local-demo"];
  const where = "workspace_id=? AND id=? AND actor=?";
  const read = () =>
    db
      .prepare(
        "SELECT rows_json,applied,expires_at FROM lead_imports WHERE " + where,
      )
      .bind(...ref)
      .first<{ rows_json: string; applied: number; expires_at: number }>();
  const item = await read();
  if (!item)
    return c.json({ code: "NOT_FOUND", message: "Import not found." }, 404);
  if (item.applied) return c.json({ rows: JSON.parse(item.rows_json) });
  if (item.expires_at <= Date.now())
    return c.json({ code: "EXPIRED", message: "Preview expired." }, 410);
  const cutoff = Date.now();
  await db.batch([
    db
      .prepare(
        `INSERT INTO leads(workspace_id,id,name,company,email,linkedin,created_at)
      SELECT i.workspace_id,r.value->>'$.id',r.value->>'$.lead.name',r.value->>'$.lead.company',
        r.value->>'$.lead.email',r.value->>'$.lead.linkedin',?
      FROM lead_imports i,json_each(i.rows_json) r
      WHERE i.workspace_id=? AND i.id=? AND i.actor=? AND i.applied=0 AND i.expires_at>?
      AND r.value->>'$.status'='ready' AND NOT EXISTS(SELECT 1 FROM leads WHERE ${match})`,
      )
      .bind(new Date(cutoff).toISOString(), ...ref, cutoff, w),
    db
      .prepare(
        `UPDATE lead_imports SET applied=1,rows_json=(
      SELECT json_group_array(json(CASE WHEN r.value->>'$.status'='ready' THEN
        json_set(r.value,'$.status',CASE WHEN EXISTS(SELECT 1 FROM leads WHERE workspace_id=? AND id=r.value->>'$.id')
        THEN 'created' ELSE 'duplicate' END) ELSE r.value END) ORDER BY r.key)
      FROM json_each(rows_json) r)
      WHERE ${where} AND applied=0 AND expires_at>?`,
      )
      .bind(w, ...ref, cutoff),
  ]);
  const saved = await read();
  if (!saved?.applied)
    return c.json({ code: "EXPIRED", message: "Preview expired." }, 410);
  return c.json({ rows: JSON.parse(saved.rows_json) });
});
export default routes;
