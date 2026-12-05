CREATE TABLE approval_policies (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id), version INTEGER NOT NULL,
 mode TEXT NOT NULL CHECK(mode IN ('self_or_manager','manager_required')),
 PRIMARY KEY(workspace_id,version)
);
INSERT INTO approval_policies SELECT id,1,CASE mode WHEN 'individual' THEN 'self_or_manager' ELSE 'manager_required' END FROM workspaces;
CREATE TRIGGER init_approval_policy AFTER INSERT ON workspaces BEGIN
 INSERT INTO approval_policies VALUES(NEW.id,1,CASE NEW.mode WHEN 'individual' THEN 'self_or_manager' ELSE 'manager_required' END);
END;
CREATE TABLE approvals (
 workspace_id TEXT NOT NULL,message_id TEXT NOT NULL,revision INTEGER NOT NULL,
 hash TEXT NOT NULL, approver_id TEXT NOT NULL, policy_version INTEGER NOT NULL,
 approved_at TEXT NOT NULL, revoked_at TEXT,
 FOREIGN KEY(workspace_id,message_id,revision) REFERENCES message_versions(workspace_id,message_id,revision),
 FOREIGN KEY(workspace_id,policy_version) REFERENCES approval_policies(workspace_id,version)
);
CREATE UNIQUE INDEX one_active_review ON approvals(workspace_id,message_id) WHERE revoked_at IS NULL;
CREATE TRIGGER record_review AFTER INSERT ON approvals BEGIN
 UPDATE messages SET approved_revision=NEW.revision,approved_at=NEW.approved_at WHERE workspace_id=NEW.workspace_id AND id=NEW.message_id AND revision=NEW.revision;
 INSERT INTO audit_events(workspace_id,actor,event,entity_id,revision) VALUES(NEW.workspace_id,NEW.approver_id,'draft_approved',NEW.message_id,NEW.revision);
END;
CREATE TRIGGER revoke_on_edit AFTER UPDATE OF revision ON messages WHEN OLD.revision != NEW.revision BEGIN
 UPDATE approvals SET revoked_at=CURRENT_TIMESTAMP WHERE workspace_id=NEW.workspace_id AND message_id=NEW.id AND revoked_at IS NULL;
END;
CREATE TRIGGER clear_review AFTER UPDATE OF revoked_at ON approvals WHEN OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL BEGIN
 UPDATE messages SET approved_revision=NULL,approved_at=NULL WHERE workspace_id=NEW.workspace_id AND id=NEW.message_id AND approved_revision=NEW.revision;
END;
CREATE TRIGGER revoke_on_membership AFTER UPDATE ON memberships WHEN NEW.status != OLD.status OR NEW.role != OLD.role BEGIN
 UPDATE approvals SET revoked_at=CURRENT_TIMESTAMP WHERE workspace_id=NEW.workspace_id AND approver_id=NEW.user_id AND revoked_at IS NULL;
END;
CREATE TRIGGER revoke_on_removal AFTER DELETE ON memberships BEGIN
 UPDATE approvals SET revoked_at=CURRENT_TIMESTAMP WHERE workspace_id=OLD.workspace_id AND approver_id=OLD.user_id AND revoked_at IS NULL;
END;
CREATE TRIGGER revoke_on_policy AFTER INSERT ON approval_policies BEGIN
 UPDATE approvals SET revoked_at=CURRENT_TIMESTAMP WHERE workspace_id=NEW.workspace_id AND policy_version<NEW.version AND revoked_at IS NULL;
END;
