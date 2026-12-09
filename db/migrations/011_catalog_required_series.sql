-- First release: no production legacy catalog exists. Fail on invalid dev data;
-- do not infer ownership, migrate data, or delete records.
ALTER TABLE author_memos ALTER COLUMN series_id SET NOT NULL;
ALTER TABLE common_master_tags ALTER COLUMN series_id SET NOT NULL;
DROP INDEX common_master_tags_legacy_name_idx;
DROP INDEX common_master_tags_series_name_idx;
CREATE UNIQUE INDEX common_master_tags_series_name_idx ON common_master_tags(series_id, group_name, name);
