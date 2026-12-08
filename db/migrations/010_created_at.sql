-- Row update and draft save times cannot reconstruct the original creation time.
-- Preserve NULL for historical rows; new nodes record the server creation time.
ALTER TABLE content_nodes ADD COLUMN created_at TIMESTAMPTZ;
