// Run from app/. Each rehearsal uses a new pair of local databases.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const temp = mkdtempSync(join(tmpdir(), "gtmos-restore-"));
const config = join(temp, "wrangler.json");
const backup = join(temp, "backup.sql");
const target = join(temp, "restored");
const source = join(temp, ".wrangler/state");
writeFileSync(
  config,
  JSON.stringify({
    name: "gtmos-restore-check",
    compatibility_date: "2026-12-01",
    d1_databases: [
      {
        binding: "DB",
        database_name: "fixture",
        database_id: "00000000-0000-0000-0000-000000000001",
        migrations_dir: resolve("migrations"),
      },
    ],
  }),
);
function wrangler(...args) {
  return execFileSync(
    process.execPath,
    ["scripts/wrangler.mjs", "d1", ...args, "--local", "--config", config],
    {
      encoding: "utf8",
      env: { ...process.env, XDG_CONFIG_HOME: join(temp, "config") },
    },
  );
}
function sql(directory, statement) {
  const results = JSON.parse(
    wrangler(
      "execute",
      "fixture",
      "--persist-to",
      directory,
      "--command",
      statement,
      "--json",
    ),
  );
  for (const result of results) assert.equal(result.success, true);
  return results.at(-1).results;
}
try {
  wrangler("migrations", "apply", "fixture");
  sql(
    source,
    "INSERT INTO leads(workspace_id,id,name,company,email,created_at) VALUES('local-demo','restore-check','Synthetic','Demo','restore@example.com','2026-12-05')",
  );
  sql(
    source,
    `INSERT INTO messages(workspace_id,id,lead_id,sender,recipient,channel,subject,body,planned_at,timezone,local_time)
    VALUES ('local-demo','message','restore-check','owner@example.com','restore@example.com','email','Fixture','Hello','2030-01-01T12:00:00Z','UTC','2030-01-01T12:00')`,
  );
  sql(
    source,
    "UPDATE messages SET approved_revision=revision,approved_at='2026-12-05' WHERE id='message'",
  );
  wrangler("export", "fixture", "--output", backup);
  wrangler("execute", "fixture", "--persist-to", target, "--file", backup);
  for (const table of [
    "d1_migrations",
    "leads",
    "accounts",
    "lead_profiles",
    "messages",
    "message_versions",
    "activity",
  ]) {
    const query = "SELECT * FROM " + table + " ORDER BY rowid";
    const original = sql(source, query);
    assert.ok(original.length > 0, table);
    assert.deepEqual(sql(target, query), original, table);
  }
  assert.deepEqual(sql(target, "PRAGMA foreign_key_check"), []);
  sql(
    target,
    "UPDATE messages SET revision=2,body='Edited',approved_at=NULL,approved_revision=NULL WHERE id='message'",
  );
  assert.equal(
    sql(
      target,
      "SELECT count(*) AS n FROM message_versions WHERE message_id='message'",
    )[0].n,
    2,
  );
  assert.equal(
    sql(source, "SELECT approved_revision FROM messages WHERE id='message'")[0]
      .approved_revision,
    1,
  );
  console.log(
    "Local D1 restore passed for migration history, leads, approval, snapshots, audit, foreign keys and post-restore writes.",
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
