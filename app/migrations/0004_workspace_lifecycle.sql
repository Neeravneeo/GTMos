ALTER TABLE workspaces ADD COLUMN mode TEXT NOT NULL DEFAULT 'company' CHECK(mode IN ('company','individual'));
ALTER TABLE workspaces ADD COLUMN timezone TEXT NOT NULL DEFAULT 'UTC';
CREATE TABLE invitations (
  token_hash TEXT PRIMARY KEY NOT NULL,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  email TEXT NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL CHECK(role IN ('admin','manager','member','viewer')),
  invited_by TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  accepted_by TEXT REFERENCES auth_users(id)
);
CREATE TRIGGER accept_invitation AFTER UPDATE OF accepted_by ON invitations
WHEN OLD.accepted_by IS NULL AND NEW.accepted_by IS NOT NULL BEGIN
  INSERT INTO memberships(workspace_id,user_id,role,status) VALUES(NEW.workspace_id,NEW.accepted_by,NEW.role,'active')
  ON CONFLICT(workspace_id,user_id) DO UPDATE SET role=excluded.role,status='active' WHERE memberships.status='revoked';
END;
