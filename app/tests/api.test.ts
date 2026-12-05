import { makeSignature } from "better-auth/crypto";
import { sessionAuth } from "../worker/session";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import app, { createApp } from "../worker/index";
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
  for (const file of [
    "0001_initial.sql",
    "0002_memberships.sql",
    "0003_auth_sessions.sql",
    "0004_workspace_lifecycle.sql",
    "0005_lead_imports.sql",
    "0006_contact_facts.sql",
    "0008_campaigns.sql",
    "0009_review_policy.sql",
  ]) {
    const sql = readFileSync(`migrations/${file}`, "utf8");
    for (const statement of sql.split(
      /(?<=;)\r?\n(?=(?:ALTER|CREATE|INSERT|PRAGMA))/,
    ))
      if (statement.trim()) await db.prepare(statement).run();
  }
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
      .prepare(
        "INSERT INTO workspaces(id,name) VALUES('other','Other workspace')",
      )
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
  it("links leads to workspace accounts and rejects stale offer edits", async () => {
    const created = await call(path + "/leads", "POST", {
      name: "Demo",
      company: "Test agency",
      email: "demo-proof@example.com",
      linkedin: "",
    });
    const { id } = (await created.json()) as { id: string };
    const detail = (await (await call(path + "/leads/" + id)).json()) as {
      account_id: string;
    };
    expect(await (await call(path + "/accounts")).json()).toContainEqual({
      id: detail.account_id,
      name: "Test agency",
    });
    expect(
      (await call(path + "/leads/" + id, "PATCH", { notes: "Call next week" }))
        .status,
    ).toBe(200);
    expect(await (await call(path + "/leads/" + id)).json()).toMatchObject({
      notes: "Call next week",
    });
    const payload = {
      version: 0,
      facts: {
        service_offer: "Consulting",
        target_company_criteria: ["Small agencies"],
      },
    };
    expect((await call(path + "/offer-facts", "PUT", payload)).status).toBe(
      200,
    );
    expect((await call(path + "/offer-facts", "PUT", payload)).status).toBe(
      409,
    );
    expect(await (await call(path + "/offer-facts")).json()).toMatchObject({
      version: 1,
      facts: payload.facts,
    });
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

describe("Authenticated workspace boundary", () => {
  const origin = "https://workspace.example";
  const worker = createApp(async (request) => {
    const id = request.headers.get("X-Test-Identity");
    return id ? { id, name: id } : null;
  });

  function request(
    route: string,
    user?: string,
    method = "GET",
    body?: unknown,
    requestOrigin = origin,
  ) {
    const headers = new Headers({ Origin: requestOrigin });
    if (user) headers.set("X-Test-Identity", user);
    if (body) headers.set("Content-Type", "application/json");
    return worker.fetch(
      new Request(origin + route, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      }),
      { DB: db, LOCAL_DEMO: "false", ASSETS: {} as Fetcher },
    );
  }

  beforeAll(async () => {
    for (const [id, name] of [
      ["workspace-a", "Workspace A"],
      ["workspace-b", "Workspace B"],
    ])
      await db
        .prepare("INSERT INTO workspaces(id,name) VALUES (?, ?)")
        .bind(id, name)
        .run();
    for (const record of [
      ["workspace-a", "alice", "member", "active"],
      ["workspace-a", "viewer", "viewer", "active"],
      ["workspace-b", "alice", "member", "revoked"],
      ["workspace-b", "bob", "owner", "active"],
    ])
      await db
        .prepare("INSERT INTO memberships VALUES (?, ?, ?, ?)")
        .bind(...record)
        .run();
  });

  it("previews mixed CSV rows and applies confirmed rows once under concurrency", async () => {
    const path = "/api/workspaces/workspace-a/imports";
    const csv =
      'name,company,email\r\n"Example, Person",Acme,import@example.com\r\nDuplicate,Acme,IMPORT@example.com\r\nInvalid,Acme,bad';
    const preview = await request(path + "/preview", "alice", "POST", { csv });
    expect(preview.status).toBe(201);
    const { id, rows } = (await preview.json()) as {
      id: string;
      rows: { status: string }[];
    };
    expect(rows.map((r) => r.status)).toEqual([
      "ready",
      "duplicate",
      "invalid",
    ]);
    const second = (await (
      await request(path + "/preview", "alice", "POST", { csv })
    ).json()) as { id: string };
    // Use a separate workspace for the foreign request.
    expect(
      (
        await request(
          "/api/workspaces/workspace-b/imports/" + id + "/apply",
          "bob",
          "POST",
          {},
        )
      ).status,
    ).toBe(404);
    const apply = async (id: string) =>
      (await (
        await request(path + "/" + id + "/apply", "alice", "POST", {})
      ).json()) as { rows: { status: string }[] };
    const [first, retry, competing] = await Promise.all([
      apply(id),
      apply(id),
      apply(second.id),
    ]);
    expect(first).toEqual(retry);
    expect([first.rows[0].status, competing.rows[0].status].sort()).toEqual([
      "created",
      "duplicate",
    ]);
    const imported = await db
      .prepare("SELECT id FROM leads WHERE workspace_id=? AND email=?")
      .bind("workspace-a", "import@example.com")
      .first<{ id: string }>();
    expect(imported).toBeTruthy();
    const detail = await request(
      "/api/workspaces/workspace-a/leads/" + imported!.id,
      "alice",
    );
    expect(detail.status).toBe(200);
    expect(await detail.json()).toMatchObject({
      company: "Acme",
      account_id: expect.any(String),
    });
    expect(
      (
        await request(path + "/preview", "alice", "POST", {
          csv: 'name,company,email\n"unfinished',
        })
      ).status,
    ).toBe(400);
    expect(
      (await request(path + "/preview", "viewer", "POST", { csv })).status,
    ).toBe(403);
    await db
      .prepare("DELETE FROM leads WHERE workspace_id=? AND email=?")
      .bind("workspace-a", "import@example.com")
      .run();
  });
  it("creates and selects workspaces, enforces invitation permissions and preserves the last owner", async () => {
    const input = { name: "Agency", mode: "company", timezone: "Asia/Kolkata" };
    const created = await request("/api/workspaces", "creator", "POST", input);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };
    const path = "/api/workspaces/" + id;
    expect(await (await request(path, "creator")).json()).toMatchObject(input);
    expect(
      (
        await request(path + "/members/creator", "creator", "PATCH", {
          role: "viewer",
          status: "active",
        })
      ).status,
    ).toBe(403);
    for (const [i, role] of [
      "admin",
      "manager",
      "member",
      "viewer",
    ].entries()) {
      const user = "invitee-" + i,
        email = user + "@example.com";
      await db
        .prepare(
          "INSERT INTO auth_users(id,name,email,email_verified,created_at,updated_at) VALUES(?,?,?,1,0,0)",
        )
        .bind(user, user, email)
        .run();
      const invite = await request(path + "/invitations", "creator", "POST", {
        email,
        role,
      });
      expect(invite.status).toBe(201);
      const { token } = (await invite.json()) as { token: string };
      expect(
        (await request("/api/invitations/accept", "creator", "POST", { token }))
          .status,
      ).toBe(403);
      expect(
        (await request("/api/invitations/accept", user, "POST", { token }))
          .status,
      ).toBe(200);
      expect(
        (await request("/api/invitations/accept", user, "POST", { token }))
          .status,
      ).toBe(403);
      expect((await request(path, user)).status).toBe(200);
      expect(
        (
          await request(path + "/invitations", user, "POST", {
            email,
            role: "member",
          })
        ).status,
      ).toBe(role === "admin" ? 201 : 403);
      expect(
        (
          await request(path + "/members/creator", user, "PATCH", {
            role: "member",
            status: "active",
          })
        ).status,
      ).toBe(403);
    }
    const invitation = await request(path + "/invitations", "creator", "POST", {
      email: "invitee-1@example.com",
      role: "admin",
    });
    const expired = (await invitation.json()) as { token: string };
    await db
      .prepare("UPDATE invitations SET expires_at=0 WHERE workspace_id=?")
      .bind(id)
      .run();
    expect(
      (
        await request("/api/invitations/accept", "invitee-1", "POST", {
          token: expired.token,
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request(path + "/members/invitee-1", "invitee-0", "PATCH", {
          role: "member",
          status: "revoked",
        })
      ).status,
    ).toBe(200);
    expect((await request(path, "invitee-1")).status).toBe(403);
    const personal = await request("/api/workspaces", "creator", "POST", {
      ...input,
      mode: "individual",
    });
    const solo = (await personal.json()) as { id: string };
    expect(
      (
        await request(
          "/api/workspaces/" + solo.id + "/invitations",
          "creator",
          "POST",
          { email: "test@example.com", role: "member" },
        )
      ).status,
    ).toBe(403);
  });

  it("lists active memberships and distinguishes missing identity from forbidden access", async () => {
    const anonymous = await request("/api/session");
    expect(anonymous.status).toBe(401);
    const session = await request("/api/session", "alice");
    expect(await session.json()).toEqual({
      mode: "authenticated",
      user: { id: "alice", name: "alice" },
      workspaces: [{ id: "workspace-a", name: "Workspace A", role: "member" }],
    });
    for (const id of ["workspace-b", "unknown", "local-demo"])
      expect(
        (await request(`/api/workspaces/${id}/leads`, "alice")).status,
      ).toBe(403);
    expect((await request("/api/workspaces/workspace-a/leads")).status).toBe(
      401,
    );
    expect(
      (
        await app.fetch(
          new Request(origin + "/api/session", {
            headers: { "X-Test-Identity": "alice" },
          }),
          { DB: db, LOCAL_DEMO: "false", ASSETS: {} as Fetcher },
        )
      ).status,
    ).toBe(401);
  });

  it("scopes reads and writes, denies cross-origin mutations and rejects authenticated approvals missing a hash", async () => {
    const a = "/api/workspaces/workspace-a";
    const b = "/api/workspaces/workspace-b";
    const lead = {
      name: "Synthetic Lead",
      company: "Example",
      email: "lead@example.com",
      linkedin: "",
    };
    expect((await request(a + "/leads", "viewer")).status).toBe(200);
    expect((await request(a + "/leads", "viewer", "POST", lead)).status).toBe(
      403,
    );
    expect(
      (
        await request(
          a + "/leads",
          "alice",
          "POST",
          lead,
          "https://other.example",
        )
      ).status,
    ).toBe(403);
    expect((await request(b + "/leads", "alice", "POST", lead)).status).toBe(
      403,
    );
    const created = await request(a + "/leads", "alice", "POST", lead);
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };
    expect(await (await request(a + "/leads", "alice")).json()).toEqual([
      expect.objectContaining({ id }),
    ]);
    expect(await (await request(b + "/leads", "bob")).json()).toEqual([]);
    expect(
      (await request(b + "/messages", "bob", "POST", draft(id))).status,
    ).toBe(404);
    expect(
      (
        await request(b + "/messages/unknown/%61pprove", "bob", "POST", {
          revision: 1,
        })
      ).status,
    ).toBe(400);
  });

  it("enforces exact review, independent company approval, personal approval and revocation", async () => {
    for (const mode of ["company","individual"]) {
      const w = "review-" + mode;
      await db.prepare("INSERT INTO workspaces(id,name,mode) VALUES(?,?,?)").bind(w,w,mode).run();
      for(const [user,role] of [["author",mode==="individual"?"owner":"member"],["reviewer","admin"]])
        await db.prepare("INSERT INTO memberships VALUES(?,?,?,'active')").bind(w,user,role).run();
      const root="/api/workspaces/"+w;
      const lead=await (await request(root+"/leads","author","POST",{name:"Demo",company:"Demo",email:"lead@example.com",linkedin:""})).json() as {id:string};
      const msg=await (await request(root+"/messages","author","POST",draft(lead.id))).json() as {id:string};
      const route=root+"/messages/"+msg.id;
      const review=await (await request(route+"/review","author")).json() as {hash:string,revision:number};
      const decision={revision:review.revision,hash:review.hash};
      expect(decision.hash).toMatch(/^[0-9a-f]{64}$/);
      const actor=mode==="individual"?"author":"reviewer";
      if(mode==="company")expect((await request(route+"/approve","author","POST",decision)).status).toBe(403);
      const results=await (await request(root+"/reviews/bulk",actor,"POST",{items:[
        {id:msg.id,...decision,hash:"0".repeat(64)},{id:msg.id,...decision}
      ]})).json();
      expect(results).toMatchObject({items:[{status:409},{status:200}]});
      if(mode==="company")await db.prepare("UPDATE memberships SET status='revoked' WHERE workspace_id=? AND user_id=?").bind(w,actor).run();
      else expect((await request(route,"author","PUT",{...draft(lead.id),revision:1,body:"Changed"})).status).toBe(200);
      expect(await db.prepare("SELECT approved_revision FROM messages WHERE workspace_id=? AND id=?").bind(w,msg.id).first()).toEqual({approved_revision:null});
      expect(await db.prepare("SELECT revoked_at FROM approvals WHERE workspace_id=? AND message_id=?").bind(w,msg.id).first("revoked_at")).toBeTruthy();
    }
  });
});

it("checks signed sessions against current D1 expiry, revocation and membership", async () => {
  const baseURL = "https://workspace.example";
  const secret = crypto.randomUUID() + crypto.randomUUID();
  const ctx = await sessionAuth(db, baseURL, secret).$context;
  const user = await ctx.internalAdapter.createUser(
    {
      name: "Session fixture",
      email: "fixture@example.com",
      emailVerified: true,
    },
    { method: "oauth" },
  );
  const env = {
    DB: db,
    ASSETS: {} as Fetcher,
    LOCAL_DEMO: "false",
    BETTER_AUTH_URL: baseURL,
    BETTER_AUTH_SECRET: secret,
  };
  const signIn = async () => {
    const session = await ctx.internalAdapter.createSession(user.id);
    const signature = await makeSignature(session.token, secret);
    return {
      session,
      cookie:
        ctx.authCookies.sessionToken.name +
        "=" +
        session.token +
        "." +
        signature,
    };
  };
  const get = (cookie: string, path = "/api/session") =>
    app.fetch(new Request(baseURL + path, { headers: { cookie } }), env);
  const active = await signIn();
  await db
    .prepare("INSERT INTO memberships VALUES (?, ?, 'viewer', 'active')")
    .bind("workspace-a", user.id)
    .run();
  expect(await (await get(active.cookie)).json()).toMatchObject({
    mode: "authenticated",
    user: { id: user.id },
    workspaces: [{ id: "workspace-a", role: "viewer" }],
  });
  expect(
    (await get(active.cookie, "/api/workspaces/workspace-a/leads")).status,
  ).toBe(200);
  await db
    .prepare("UPDATE memberships SET status='revoked' WHERE user_id=?")
    .bind(user.id)
    .run();
  expect(
    (await get(active.cookie, "/api/workspaces/workspace-a/leads")).status,
  ).toBe(403);
  expect((await get(active.cookie + "x")).status).toBe(401);
  await ctx.internalAdapter.deleteSession(active.session.token);
  expect((await get(active.cookie)).status).toBe(401);
  const expired = await signIn();
  await db
    .prepare("UPDATE auth_sessions SET expires_at=0 WHERE id=?")
    .bind(expired.session.id)
    .run();
  expect((await get(expired.cookie)).status).toBe(401);
});

it("completes Google authorization and sign-out with a synthetic provider exchange", async () => {
  const origin = "https://workspace.example";
  const env = {
    DB: db,
    ASSETS: {} as Fetcher,
    LOCAL_DEMO: "false",
    BETTER_AUTH_URL: origin,
    BETTER_AUTH_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    GOOGLE_CLIENT_ID: "synthetic-client",
    GOOGLE_CLIENT_SECRET: "synthetic-secret",
  };
  const post = (path: string, cookie = "") =>
    app.fetch(
      new Request(origin + path, {
        method: "POST",
        headers: {
          Origin: origin,
          Cookie: cookie,
          "Content-Type": "application/json",
        },
        body: "{}",
      }),
      env,
    );
  const start = await post("/api/auth/google");
  expect(start.status).toBe(200);
  const authorization = new URL(((await start.json()) as { url: string }).url);
  const callback = origin + "/api/auth/callback/google";
  expect(authorization.origin).toBe("https://accounts.google.com");
  expect(authorization.searchParams.get("redirect_uri")).toBe(callback);
  expect(authorization.searchParams.get("scope")?.split(" ").sort()).toEqual([
    "email",
    "openid",
    "profile",
  ]);
  expect(authorization.searchParams.get("code_challenge_method")).toBe("S256");
  const state = authorization.searchParams.get("state");
  expect(state).toBeTruthy();
  const cookies = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((x) => x.split(";")[0])
      .join("; ");
  const { generateKeyPairSync, sign } = await import("node:crypto");
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const encode = (x: unknown) =>
    Buffer.from(JSON.stringify(x)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const payload =
    encode({ alg: "RS256", kid: "fixture" }) +
    "." +
    encode({
      iss: "https://accounts.google.com",
      aud: env.GOOGLE_CLIENT_ID,
      sub: "synthetic-subject",
      email: "oidc@example.com",
      email_verified: true,
      name: "OIDC fixture",
      iat: now,
      exp: now + 300,
    });
  const jwt =
    payload +
    "." +
    sign("sha256", Buffer.from(payload), keys.privateKey).toString("base64url");
  const mock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.href === "https://oauth2.googleapis.com/token")
        return Response.json({
          access_token: "fixture",
          token_type: "Bearer",
          expires_in: 300,
          id_token: jwt,
        });
      if (url.href === "https://www.googleapis.com/oauth2/v3/certs")
        return Response.json({
          keys: [
            {
              ...keys.publicKey.export({ format: "jwk" }),
              kid: "fixture",
              alg: "RS256",
            },
          ],
        });
      throw new Error("Unexpected provider host " + url.host);
    });
  try {
    const denied = await app.fetch(
      new Request(callback + "?code=test&state=unknown", {
        headers: { Cookie: cookies(start) },
      }),
      env,
    );
    expect(denied.headers.get("location")).not.toBe(origin + "/");
    expect(cookies(denied)).not.toContain("session_token=");
    expect(mock).not.toHaveBeenCalled();
    const finish = await app.fetch(
      new Request(callback + "?code=test&state=" + encodeURIComponent(state!), {
        headers: { Cookie: cookies(start) },
      }),
      env,
    );
    expect(finish.headers.get("location")).toBe(origin + "/");
    const cookie = cookies(finish);
    const session = () =>
      app.fetch(
        new Request(origin + "/api/session", { headers: { Cookie: cookie } }),
        env,
      );
    expect(await (await session()).json()).toMatchObject({
      mode: "authenticated",
      user: { name: "OIDC fixture" },
      workspaces: [],
    });
    expect(
      await db
        .prepare(
          "SELECT access_token,refresh_token,id_token FROM auth_accounts WHERE account_id=?",
        )
        .bind("synthetic-subject")
        .first(),
    ).toEqual({ access_token: null, refresh_token: null, id_token: null });
    expect((await post("/api/auth/sign-out", cookie)).status).toBe(200);
    expect((await session()).status).toBe(401);
  } finally {
    mock.mockRestore();
  }
});

it("snapshots campaigns and audits immutable per-lead step revisions", async () => {
  const lead = await (await call(path + "/leads", "POST", {
    name:"Campaign lead", company:"Example", email:"campaign@example.com", linkedin:""
  })).json() as {id:string};
  const campaign = await (await call(path + "/campaigns","POST",{name:"Pilot",goal:"Meet buyers"})).json() as {id:string, strategy_json:string};
  expect(JSON.parse(campaign.strategy_json)).toBeTypeOf("object");
  const enrollmentPath = path + "/campaigns/" + campaign.id + "/enrollments";
  const enrollment = await (await call(enrollmentPath,"POST",{lead_id:lead.id})).json() as {id:string};
  expect(await (await call(enrollmentPath,"POST",{lead_id:lead.id})).json()).toMatchObject({id:enrollment.id});
  const step = {...draft(lead.id),enrollment_id:enrollment.id,step_no:1};
  expect((await call(path+"/messages","POST",{...step,enrollment_id:"missing"})).status).toBe(409);
  const initial=await call(path+"/messages","POST",step);
  expect(initial.status).toBe(201);
  const message=await initial.json() as {id:string};
  expect((await call(path+"/messages","POST",step)).status).toBe(409);
  expect((await call(path+"/messages/"+message.id,"PUT",{...draft(lead.id),revision:1,subject:"Revised"})).status).toBe(200);
  expect((await db.prepare("SELECT event FROM audit_events WHERE entity_id=? ORDER BY id").bind(message.id).all()).results).toEqual([{event:"draft_created"},{event:"draft_revised"}]);
  await expect(db.prepare("UPDATE message_versions SET snapshot='{}' WHERE message_id=?").bind(message.id).run()).rejects.toThrow();
});
