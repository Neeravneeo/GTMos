CREATE TABLE memberships (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'member', 'viewer')),
  status TEXT NOT NULL CHECK (status IN ('active', 'revoked')),
  PRIMARY KEY (workspace_id, user_id)
);
CREATE INDEX memberships_by_user_status ON memberships(user_id, status);
