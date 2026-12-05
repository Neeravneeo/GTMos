CREATE TABLE campaigns (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id), id TEXT NOT NULL,
 name TEXT NOT NULL, goal TEXT NOT NULL, owner_user_id TEXT NOT NULL,
 fact_version INTEGER, strategy_json TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(workspace_id,id),
 FOREIGN KEY(workspace_id,fact_version) REFERENCES workspace_fact_versions(workspace_id,version)
);
CREATE TABLE enrollments (
 workspace_id TEXT NOT NULL, id TEXT NOT NULL, campaign_id TEXT NOT NULL, lead_id TEXT NOT NULL,
 owner_user_id TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'prospect', status TEXT NOT NULL DEFAULT 'active',
 PRIMARY KEY(workspace_id,id), UNIQUE(workspace_id,campaign_id,lead_id),
 FOREIGN KEY(workspace_id,campaign_id) REFERENCES campaigns(workspace_id,id),
 FOREIGN KEY(workspace_id,lead_id) REFERENCES leads(workspace_id,id)
);
ALTER TABLE messages ADD COLUMN enrollment_id TEXT;
ALTER TABLE messages ADD COLUMN step_no INTEGER;
ALTER TABLE messages ADD COLUMN author_user_id TEXT;
CREATE UNIQUE INDEX enrollment_step ON messages(workspace_id,enrollment_id,step_no);
CREATE TRIGGER validate_enrolled_step BEFORE INSERT ON messages WHEN NEW.enrollment_id IS NOT NULL OR NEW.step_no IS NOT NULL BEGIN
 SELECT CASE WHEN NEW.step_no IS NULL OR NEW.step_no < 1 OR NOT EXISTS(SELECT 1 FROM enrollments WHERE workspace_id=NEW.workspace_id AND lead_id=NEW.lead_id AND id=NEW.enrollment_id) THEN RAISE(ABORT,'invalid enrollment step') END;
END;
CREATE TRIGGER keep_step_enrollment BEFORE UPDATE ON messages WHEN OLD.enrollment_id IS NOT NEW.enrollment_id OR OLD.step_no IS NOT NEW.step_no OR (OLD.enrollment_id IS NOT NULL AND OLD.lead_id != NEW.lead_id) BEGIN
 SELECT RAISE(ABORT,'enrollment step is immutable');
END;
CREATE TRIGGER immutable_version_update BEFORE UPDATE ON message_versions BEGIN
 SELECT RAISE(ABORT,'message revisions are immutable');
END;
CREATE TRIGGER immutable_version_delete BEFORE DELETE ON message_versions BEGIN
 SELECT RAISE(ABORT,'message revisions are immutable');
END;
CREATE TABLE audit_events (
 id INTEGER PRIMARY KEY, workspace_id TEXT NOT NULL REFERENCES workspaces(id), actor TEXT NOT NULL,
 event TEXT NOT NULL, entity_id TEXT NOT NULL, revision INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX audit_workspace ON audit_events(workspace_id,id);
CREATE TRIGGER audit_campaign AFTER INSERT ON campaigns BEGIN
 INSERT INTO audit_events(workspace_id,actor,event,entity_id) VALUES(NEW.workspace_id,NEW.owner_user_id,'campaign_created',NEW.id);
END;
CREATE TRIGGER audit_enrollment AFTER INSERT ON enrollments BEGIN
 INSERT INTO audit_events(workspace_id,actor,event,entity_id) VALUES(NEW.workspace_id,NEW.owner_user_id,'lead_enrolled',NEW.id);
END;
CREATE TRIGGER audit_draft AFTER INSERT ON messages BEGIN
 INSERT INTO audit_events(workspace_id,actor,event,entity_id,revision) VALUES(NEW.workspace_id,coalesce(NEW.author_user_id,'local-demo'),'draft_created',NEW.id,NEW.revision);
END;
CREATE TRIGGER audit_revision AFTER UPDATE OF revision ON messages WHEN NEW.revision != OLD.revision BEGIN
 INSERT INTO audit_events(workspace_id,actor,event,entity_id,revision) VALUES(NEW.workspace_id,coalesce(NEW.author_user_id,'legacy'),'draft_revised',NEW.id,NEW.revision);
END;
