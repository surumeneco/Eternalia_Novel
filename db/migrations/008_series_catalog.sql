-- Series catalogs coexist with unassigned legacy rows until explicit migration.
-- Never guess the owner of an existing private memo or tag.
ALTER TABLE author_memos ADD COLUMN series_id UUID REFERENCES content_nodes(id) ON DELETE RESTRICT;
ALTER TABLE author_memos ADD COLUMN deleted_at TIMESTAMPTZ;
ALTER TABLE common_master_tags ADD COLUMN series_id UUID REFERENCES content_nodes(id) ON DELETE RESTRICT;
ALTER TABLE common_master_tags DROP CONSTRAINT common_master_tags_group_name_name_key;
CREATE UNIQUE INDEX common_master_tags_series_name_idx ON common_master_tags(series_id, group_name, name) WHERE series_id IS NOT NULL;
CREATE UNIQUE INDEX common_master_tags_legacy_name_idx ON common_master_tags(group_name, name) WHERE series_id IS NULL;
CREATE INDEX author_memos_series_updated_idx ON author_memos(series_id, updated_at DESC, id) WHERE deleted_at IS NULL;
