CREATE TABLE IF NOT EXISTS files (
  file_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_files_owner_created
ON files (owner_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_files_owner_name
ON files (owner_id, name);
