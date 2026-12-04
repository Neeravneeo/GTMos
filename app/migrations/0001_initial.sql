PRAGMA foreign_keys = ON;
CREATE TABLE workspaces (id TEXT PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO workspaces VALUES ('local-demo', 'Local demo workspace');
CREATE TABLE leads (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  company TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  linkedin TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, id)
);
CREATE TABLE messages (
  workspace_id TEXT NOT NULL,
  id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  sender TEXT NOT NULL,
  recipient TEXT NOT NULL,
  channel TEXT NOT NULL CHECK(channel IN ('email','linkedin')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  planned_at TEXT NOT NULL,
  timezone TEXT NOT NULL,
  local_time TEXT NOT NULL,
  approved_revision INTEGER,
  approved_at TEXT,
  PRIMARY KEY (workspace_id,id),
  FOREIGN KEY (workspace_id,lead_id) REFERENCES leads(workspace_id,id)
);
CREATE TABLE message_versions (
  workspace_id TEXT NOT NULL,
  message_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  snapshot TEXT NOT NULL,
  PRIMARY KEY(workspace_id,message_id,revision),
  FOREIGN KEY(workspace_id,message_id) REFERENCES messages(workspace_id,id)
);
CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  message_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'Local demo owner',
  created_at TEXT NOT NULL
);
CREATE TRIGGER version_insert AFTER INSERT ON messages BEGIN
  INSERT INTO message_versions VALUES (NEW.workspace_id,NEW.id,NEW.revision,json_object('sender',NEW.sender,'recipient',NEW.recipient,'channel',NEW.channel,'subject',NEW.subject,'body',NEW.body,'planned_at',NEW.planned_at,'timezone',NEW.timezone,'local_time',NEW.local_time));
  INSERT INTO activity(workspace_id,message_id,revision,action,created_at) VALUES (NEW.workspace_id,NEW.id,NEW.revision,'Draft saved',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
CREATE TRIGGER version_update AFTER UPDATE OF revision ON messages WHEN NEW.revision != OLD.revision BEGIN
  INSERT INTO message_versions VALUES (NEW.workspace_id,NEW.id,NEW.revision,json_object('sender',NEW.sender,'recipient',NEW.recipient,'channel',NEW.channel,'subject',NEW.subject,'body',NEW.body,'planned_at',NEW.planned_at,'timezone',NEW.timezone,'local_time',NEW.local_time));
  INSERT INTO activity(workspace_id,message_id,revision,action,created_at) VALUES (NEW.workspace_id,NEW.id,NEW.revision,'Revised; approval cleared',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
CREATE TRIGGER approval_update AFTER UPDATE OF approved_revision ON messages WHEN NEW.approved_revision IS NOT NULL AND OLD.approved_revision IS NULL BEGIN
  INSERT INTO activity(workspace_id,message_id,revision,action,created_at) VALUES (NEW.workspace_id,NEW.id,NEW.revision,'Approved for non-sending schedule',NEW.approved_at);
END;
CREATE INDEX schedule_idx ON messages(workspace_id,approved_revision,planned_at);
CREATE INDEX activity_idx ON activity(workspace_id,id);
