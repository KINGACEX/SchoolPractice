-- Ensure concurrent share-link creation cannot leave multiple active links for one file.
CREATE UNIQUE INDEX IF NOT EXISTS idx_share_tokens_one_active_per_file
ON share_tokens (file_id)
WHERE revoked_at IS NULL;
