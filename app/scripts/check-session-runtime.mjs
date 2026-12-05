// Run from app/ after npm run build.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { makeSignature } from "better-auth/crypto";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const origin = "https://workspace.example";
const secret = randomUUID() + randomUUID();
const runtime = new Miniflare(
  convertV4MiniflareOptions({
    modules: true,
    scriptPath: "dist-worker/index.js",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    cf: false,
    d1Databases: ["DB"],
    bindings: {
      LOCAL_DEMO: "false",
      BETTER_AUTH_SECRET: secret,
      BETTER_AUTH_URL: origin,
      GOOGLE_CLIENT_ID: "synthetic-client",
      GOOGLE_CLIENT_SECRET: "synthetic-secret",
    },
  }),
);

try {
  const db = await runtime.getD1Database("DB");
  async function migrate(file) {
    const sql = await readFile(
      new URL("../migrations/" + file, import.meta.url),
      "utf8",
    );
    for (const statement of sql
      .trim()
      .split(/(?<=;)\r?\n(?=(?:ALTER|CREATE|INSERT|PRAGMA))/))
      await db.prepare(statement).run();
  }
  await migrate("0001_initial.sql");
  await db
    .prepare(
      "INSERT INTO leads VALUES ('local-demo','old','Demo','Example','demo@example.com','','2026-01-01')",
    )
    .run();
  await migrate("0002_memberships.sql");
  await migrate("0003_auth_sessions.sql");
  await migrate("0004_workspace_lifecycle.sql");
  await migrate("0005_lead_imports.sql");
  await migrate("0006_contact_facts.sql");
  await migrate("0008_campaigns.sql");
  await migrate("0009_review_policy.sql");
  assert.equal(
    await db
      .prepare("SELECT count(*) AS n FROM lead_profiles WHERE lead_id='old'")
      .first("n"),
    1,
  );
  const initiation = await runtime.dispatchFetch(origin + "/api/auth/google", {
    method: "POST",
    headers: { Origin: origin },
  });
  assert.equal(initiation.status, 200);
  const authorization = new URL((await initiation.json()).url);
  assert.equal(authorization.origin, "https://accounts.google.com");
  assert.equal(
    authorization.searchParams.get("redirect_uri"),
    origin + "/api/auth/callback/google",
  );

  assert.equal(
    await db
      .prepare(
        "SELECT name FROM leads WHERE workspace_id='local-demo' AND id='old'",
      )
      .first("name"),
    "Demo",
  );
  assert.deepEqual(
    (await db.prepare("PRAGMA foreign_key_check").all()).results,
    [],
  );
  const plan = await db
    .prepare(
      "EXPLAIN QUERY PLAN SELECT role FROM memberships WHERE workspace_id=? AND user_id=? AND status='active'",
    )
    .bind("w", "u")
    .all();
  assert.match(
    plan.results.map((row) => row.detail).join(" "),
    /SEARCH memberships USING INDEX/,
  );
  await db
    .prepare(
      "INSERT INTO workspaces(id,name) VALUES ('w','Synthetic workspace')",
    )
    .run();
  await db
    .prepare(
      "INSERT INTO auth_users VALUES ('u','Demo','demo@example.com',1,NULL,0,0)",
    )
    .run();
  await db
    .prepare("INSERT INTO memberships VALUES ('w','u','viewer','active')")
    .run();
  const token = randomUUID();
  const cookie =
    "__Secure-better-auth.session_token=" +
    token +
    "." +
    (await makeSignature(token, secret));
  const get = (path) =>
    runtime.dispatchFetch(origin + path, { headers: { cookie } });
  await db
    .prepare(
      "INSERT INTO auth_sessions (id, token, user_id, expires_at, created_at, updated_at) VALUES ('s',?,'u',?,?,?)",
    )
    .bind(token, Date.now() + 600000, Date.now(), Date.now())
    .run();
  assert.deepEqual((await (await get("/api/session")).json()).workspaces, [
    { id: "w", name: "Synthetic workspace", role: "viewer" },
  ]);
  assert.equal((await get("/api/workspaces/w/leads")).status, 200);
  if (process.argv.includes("--measure")) {
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
    const plaintext = new TextEncoder().encode("synthetic-test-token");
    await db
      .prepare(
        "CREATE TABLE probe_jobs (id INTEGER PRIMARY KEY, claimed INTEGER NOT NULL DEFAULT 0)",
      )
      .run();
    await db.batch(
      Array.from({ length: 21 }, (_, i) =>
        db.prepare("INSERT INTO probe_jobs(id) VALUES (?)").bind(i),
      ),
    );
    async function measure(label, operation) {
      const samples = [];
      for (let i = 0; i < 21; i++) {
        const start = performance.now();
        await operation();
        if (i) samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      console.log(label, "local elapsed ms", {
        median: samples[9].toFixed(2),
        p95: samples[18].toFixed(2),
      });
    }
    await measure("session API", async () =>
      assert.equal((await (await get("/api/session")).json()).user.id, "u"),
    );
    await measure("D1 membership", async () =>
      assert.equal(
        await db
          .prepare(
            "SELECT role FROM memberships WHERE workspace_id=? AND user_id=? AND status='active'",
          )
          .bind("w", "u")
          .first("role"),
        "viewer",
      ),
    );
    await measure("Node WebCrypto token round trip", async () => {
      const params = {
        name: "AES-GCM",
        iv: crypto.getRandomValues(new Uint8Array(12)),
      };
      const ciphertext = await crypto.subtle.encrypt(params, key, plaintext);
      assert.deepEqual(
        new Uint8Array(await crypto.subtle.decrypt(params, key, ciphertext)),
        plaintext,
      );
    });
    await measure("D1 bounded job claim", async () =>
      assert.equal(
        (
          await db
            .prepare(
              "UPDATE probe_jobs SET claimed=1 WHERE id=(SELECT id FROM probe_jobs WHERE claimed=0 ORDER BY id LIMIT 1) AND claimed=0",
            )
            .run()
        ).meta.changes,
        1,
      ),
    );
  }
  await db.prepare("UPDATE auth_sessions SET expires_at=0 WHERE id='s'").run();
  assert.equal((await get("/api/session")).status, 401);
  console.log(
    "Bundled Worker session, expiry, indexed membership, and populated D1 upgrade passed.",
  );
} finally {
  await runtime.dispose();
}
