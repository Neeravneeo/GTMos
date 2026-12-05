CREATE TABLE lead_imports (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id), id TEXT NOT NULL,
 actor TEXT NOT NULL, rows_json TEXT NOT NULL, expires_at INTEGER NOT NULL,
 applied INTEGER NOT NULL DEFAULT 0 CHECK(applied IN (0,1)),
 PRIMARY KEY(workspace_id,id)
);
