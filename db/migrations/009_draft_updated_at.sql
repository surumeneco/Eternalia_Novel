-- The previous updated_at also changes on publication/visibility/reordering.
-- Do not invent a historical draft-save timestamp for existing rows.
ALTER TABLE content_nodes ADD COLUMN draft_updated_at TIMESTAMPTZ;
