-- A group only organizes tags. Each name identifies a single tag in a series.
DROP INDEX common_master_tags_ungrouped_name_idx;
DROP INDEX common_master_tags_series_name_idx;
CREATE UNIQUE INDEX common_master_tags_series_name_idx ON common_master_tags(series_id, name);
