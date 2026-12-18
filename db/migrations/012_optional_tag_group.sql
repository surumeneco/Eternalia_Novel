-- A missing group is a single namespace per series, just like each named group.
ALTER TABLE common_master_tags ALTER COLUMN group_name DROP NOT NULL;
CREATE UNIQUE INDEX common_master_tags_ungrouped_name_idx
  ON common_master_tags(series_id, name) WHERE group_name IS NULL;
