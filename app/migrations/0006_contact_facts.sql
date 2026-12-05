CREATE TABLE accounts (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id), id TEXT NOT NULL, name TEXT NOT NULL,
 PRIMARY KEY(workspace_id,id), UNIQUE(workspace_id,name COLLATE NOCASE)
);
CREATE TABLE lead_profiles (
 workspace_id TEXT NOT NULL, lead_id TEXT NOT NULL, account_id TEXT NOT NULL,
 job_title TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
 PRIMARY KEY(workspace_id,lead_id),
 FOREIGN KEY(workspace_id,lead_id) REFERENCES leads(workspace_id,id) ON DELETE CASCADE,
 FOREIGN KEY(workspace_id,account_id) REFERENCES accounts(workspace_id,id)
);
INSERT INTO accounts SELECT workspace_id,lower(hex(randomblob(16))),min(trim(company)) FROM leads GROUP BY workspace_id,trim(company) COLLATE NOCASE;
INSERT INTO lead_profiles(workspace_id,lead_id,account_id) SELECT l.workspace_id,l.id,a.id FROM leads l JOIN accounts a ON a.workspace_id=l.workspace_id AND a.name=trim(l.company) COLLATE NOCASE;
CREATE TRIGGER create_lead_profile AFTER INSERT ON leads BEGIN
  INSERT INTO accounts(workspace_id,id,name) VALUES(NEW.workspace_id,lower(hex(randomblob(16))),trim(NEW.company)) ON CONFLICT DO NOTHING;
  INSERT INTO lead_profiles(workspace_id,lead_id,account_id) SELECT NEW.workspace_id,NEW.id,id FROM accounts WHERE workspace_id=NEW.workspace_id AND name=trim(NEW.company) COLLATE NOCASE;
END;
CREATE INDEX contact_email ON leads(workspace_id,lower(trim(email)));
CREATE INDEX contact_linkedin ON leads(workspace_id,lower(trim(linkedin)));
CREATE TABLE workspace_fact_versions (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id), version INTEGER NOT NULL,
 facts_json TEXT NOT NULL, confirmed_by TEXT NOT NULL, confirmed_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,version)
);
