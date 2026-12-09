CREATE TABLE IF NOT EXISTS share_tokens (
  token_hash TEXT PRIMARY KEY,
  file_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY (file_id) REFERENCES files(file_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_share_tokens_file_owner
ON share_tokens (file_id, owner_id, revoked_at);

CREATE INDEX IF NOT EXISTS idx_share_tokens_expiry
ON share_tokens (expires_at);
