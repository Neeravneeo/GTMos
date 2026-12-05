CREATE TABLE research_sources (
 workspace_id TEXT NOT NULL, lead_id TEXT NOT NULL, id TEXT NOT NULL,
 source_url TEXT NOT NULL, final_url TEXT, checked_at TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('retrieved','unknown')), reason TEXT, excerpt TEXT,
 PRIMARY KEY(workspace_id,id),
 FOREIGN KEY(workspace_id,lead_id) REFERENCES leads(workspace_id,id)
);
CREATE INDEX research_by_lead ON research_sources(workspace_id,lead_id,checked_at);
