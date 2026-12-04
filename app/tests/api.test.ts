import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import app from "../worker/index";
import { demoAllowed } from "../worker/validation";
let mf: Miniflare, db: D1Database;
const path = "/api/workspaces/local-demo";
async function call(
  route: string,
  method = "GET",
  body?: unknown,
  flag = "true",
) {
  return app.fetch(
    new Request("http://localhost" + route, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }),
    { DB: db, LOCAL_DEMO: flag, ASSETS: {} as Fetcher },
  );
}
const future = () => {
  const d = new Date(Date.now() + 86400000);
  d.setSeconds(0, 0);
  return d.toISOString();
};
function draft(lead_id: string) {
  const planned_at = future();
  return {
    lead_id,
    sender: "owner@example.com",
    channel: "email",
    subject: "A considered introduction",
    body: "Hello, would a short discovery call be useful?",
    planned_at,
    timezone: "UTC",
    local_time: planned_at.slice(0, 16),
  };
}
beforeAll(async () => {
  mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: 'export default {fetch(){return new Response("test")}}',
      d1Databases: ["DB"],
      cf: false,
    }),
  );
  db = (await mf.getD1Database("DB")) as unknown as D1Database;
  const sql = readFileSync("migrations/0001_initial.sql", "utf8");
  for (const statement of sql.split(/(?<=;)\r?\n(?=(?:CREATE|INSERT|PRAGMA))/))
    if (statement.trim()) await db.prepare(statement).run();
});
afterAll(async () => {
  await mf?.dispose();
});
describe("Local identity boundary", () => {
  it("requires flag and loopback host, rejects cross-origin and deployed requests", () => {
    expect(
      demoAllowed(new Request("http://localhost/api/session"), "false"),
    ).toBe(false);
    expect(
      demoAllowed(new Request("https://example.com/api/session"), "true"),
    ).toBe(false);
    expect(
      demoAllowed(
        new Request("http://localhost/api/session", {
          headers: { Origin: "https://evil.example" },
        }),
        "true",
      ),
    ).toBe(false);
    const req = new Request("https://gtm-os.workers.dev/api/session");
    Object.defineProperty(req, "cf", { value: { colo: "BOM" } });
    expect(demoAllowed(req, "true")).toBe(false);
    expect(
      demoAllowed(new Request("http://localhost/api/session"), "true"),
    ).toBe(true);
  });
  it("fails closed through API and rejects unsafe mutation content types", async () => {
    expect(
      (
        await app.fetch(new Request("https://gtm-os.workers.dev/api/session"), {
          DB: db,
          LOCAL_DEMO: "true",
          ASSETS: {} as Fetcher,
        })
      ).status,
    ).toBe(401);
    expect((await call("/api/session", "GET", undefined, "false")).status).toBe(
      401,
    );
    expect(
      (
        await app.fetch(
          new Request("http://localhost" + path + "/leads", {
            method: "POST",
            headers: { "Content-Type": "text/plain" },
            body: "{}",
          }),
          { DB: db, LOCAL_DEMO: "true", ASSETS: {} as Fetcher },
        )
      ).status,
    ).toBe(415);
  });
});
describe("D1 approval and tenant boundaries", () => {
  it("validates contact data and dates", async () => {
    expect(
      (
        await call(path + "/leads", "POST", {
          name: "A",
          company: "B",
          email: "",
          linkedin: "",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(path + "/leads", "POST", {
          name: "A",
          company: "B",
          email: "bad",
          linkedin: "",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(path + "/leads", "POST", {
          name: "A",
          company: "B",
          email: "",
          linkedin: "https://evil.example/in/a",
        })
      ).status,
    ).toBe(400);
    const lead = (await (
      await call(path + "/leads", "POST", {
        name: "A",
        company: "B",
        email: "a@example.com",
        linkedin: "",
      })
    ).json()) as { id: string };
    expect(
      (
        await call(path + "/messages", "POST", {
          ...draft(lead.id),
          planned_at: "2020-01-01T00:00:00.000Z",
          local_time: "2020-01-01T00:00",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(path + "/messages", "POST", {
          ...draft(lead.id),
          body: "Hello {{name}}",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(path + "/messages", "POST", {
          ...draft(lead.id),
          local_time: "2099-01-01T00:00",
        })
      ).status,
    ).toBe(400);
  });
  it("preserves exact snapshot and schedule, clears approval on edit, rejects stale decisions", async () => {
    const lead = (await (
      await call(path + "/leads", "POST", {
        name: "Mira",
        company: "Example Studio",
        email: "mira@example.com",
        linkedin: "",
      })
    ).json()) as { id: string };
    const input = draft(lead.id);
    const created = await call(path + "/messages", "POST", input);
    expect(created.status).toBe(201);
    const message = (await created.json()) as { id: string; revision: number };
    expect(
      (
        await call(path + `/messages/${message.id}/approve`, "POST", {
          revision: 1,
        })
      ).status,
    ).toBe(200);
    let schedule = (await (await call(path + "/schedule")).json()) as Array<{
      id: string;
      body: string;
      planned_at: string;
      recipient: string;
    }>;
    expect(schedule.find((x) => x.id === message.id)).toMatchObject({
      body: input.body,
      planned_at: input.planned_at,
      recipient: "mira@example.com",
    });
    const results = await Promise.all([
      call(path + `/messages/${message.id}`, "PUT", {
        ...input,
        body: "Revised exact copy",
        revision: 1,
      }),
      call(path + `/messages/${message.id}`, "PUT", {
        ...input,
        body: "Competing revision",
        revision: 1,
      }),
    ]);
    expect(results.map((x) => x.status).sort()).toEqual([200, 409]);
    schedule = (await (
      await call(path + "/schedule")
    ).json()) as typeof schedule;
    expect(schedule.some((x) => x.id === message.id)).toBe(false);
    expect(
      (
        await call(path + `/messages/${message.id}/approve`, "POST", {
          revision: 1,
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await call(path + `/messages/${message.id}/approve`, "POST", {
          revision: 2,
        })
      ).status,
    ).toBe(200);
    const rows = await db
      .prepare(
        "SELECT snapshot FROM message_versions WHERE workspace_id=? AND message_id=? ORDER BY revision",
      )
      .bind("local-demo", message.id)
      .all<{ snapshot: string }>();
    expect(rows.results).toHaveLength(2);
    expect(JSON.parse(rows.results[0].snapshot).body).toBe(input.body);
    expect(
      (
        await db
          .prepare(
            "SELECT action FROM activity WHERE workspace_id=? AND message_id=?",
          )
          .bind("local-demo", message.id)
          .all()
      ).results,
    ).toHaveLength(4);
    const later = new Date(Date.now() + 172800000);
    later.setSeconds(0, 0);
    expect(
      (
        await call(path + `/messages/${message.id}`, "PUT", {
          ...input,
          revision: 2,
          planned_at: later.toISOString(),
          local_time: later.toISOString().slice(0, 16),
        })
      ).status,
    ).toBe(200);
    expect(
      ((await (await call(path + "/schedule")).json()) as typeof schedule).some(
        (x) => x.id === message.id,
      ),
    ).toBe(false);
  });
  it("does not disclose or mutate another workspace records", async () => {
    await db
      .prepare("INSERT INTO workspaces VALUES('other','Other workspace')")
      .run();
    await db
      .prepare(
        "INSERT INTO leads VALUES('other','foreign-lead','Private','Private','private@example.com','',?)",
      )
      .bind(new Date().toISOString())
      .run();
    expect((await call("/api/workspaces/other/leads")).status).toBe(404);
    expect(
      (await call(path + "/messages", "POST", draft("foreign-lead"))).status,
    ).toBe(404);
    expect(
      (
        await call(path + "/messages/foreign-message/approve", "POST", {
          revision: 1,
        })
      ).status,
    ).toBe(404);
    const leads = (await (await call(path + "/leads")).json()) as {
      id: string;
    }[];
    expect(leads.some((l) => l.id === "foreign-lead")).toBe(false);
    const foreign = draft("foreign-lead");
    await db
      .prepare(
        "INSERT INTO messages(workspace_id,id,lead_id,sender,recipient,channel,subject,body,planned_at,timezone,local_time) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
      )
      .bind(
        "other",
        "foreign-message",
        "foreign-lead",
        foreign.sender,
        "private@example.com",
        foreign.channel,
        foreign.subject,
        foreign.body,
        foreign.planned_at,
        foreign.timezone,
        foreign.local_time,
      )
      .run();
    expect(
      (
        await call(path + "/messages/foreign-message/approve", "POST", {
          revision: 1,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await call(path + "/messages/foreign-message", "PUT", {
          ...draft(leads[0].id),
          revision: 1,
        })
      ).status,
    ).toBe(404);
    expect(
      await db
        .prepare(
          "SELECT revision,approved_revision FROM messages WHERE workspace_id=? AND id=?",
        )
        .bind("other", "foreign-message")
        .first(),
    ).toMatchObject({ revision: 1, approved_revision: null });
  });
  it("reports unavailable providers and has no send route", async () => {
    const connections = (await (
      await call(path + "/connections")
    ).json()) as Record<string, { connected: boolean }>;
    expect(Object.values(connections).every((c) => !c.connected)).toBe(true);
    expect(
      (await call(path + "/messages/test/send-now", "POST", {})).status,
    ).toBe(404);
  });
});
