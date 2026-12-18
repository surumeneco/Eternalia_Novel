-- Author text has no product-specific length boundary. Hash exclusion
-- rechecks equality on collisions without indexing unbounded text in a btree.
ALTER TABLE author_memos ALTER COLUMN title TYPE text;
DROP INDEX common_master_tags_order_idx;
DROP INDEX common_master_divisions_order_idx;
DROP INDEX common_master_tags_series_name_idx;
ALTER TABLE common_master_divisions DROP CONSTRAINT common_master_divisions_kind_name_key;
ALTER TABLE common_master_tags
  ALTER COLUMN group_name TYPE text, ALTER COLUMN name TYPE text,
  ALTER COLUMN sort_order TYPE bigint;
ALTER TABLE common_master_divisions
  ALTER COLUMN kind TYPE text, ALTER COLUMN name TYPE text,
  ALTER COLUMN value TYPE text, ALTER COLUMN sort_order TYPE bigint;
ALTER TABLE common_master_tags ADD CONSTRAINT common_master_tags_series_name_idx
  EXCLUDE USING hash ((series_id::text || name) WITH =);
ALTER TABLE common_master_divisions ADD CONSTRAINT common_master_divisions_kind_name_key
  EXCLUDE USING hash ((length(kind)::text || ':' || kind || name) WITH =);
CREATE INDEX common_master_tags_series_idx ON common_master_tags(series_id);

-- Keep the outgoing edition at most until the next explicit publication.
ALTER TABLE published_snapshots ADD COLUMN previous_publication jsonb;
CREATE FUNCTION public_editions(instant timestamptz)
RETURNS TABLE(node_id uuid, parent_id uuid, sort_order integer, snapshot jsonb,
              published_at timestamptz, public_since timestamptz)
LANGUAGE sql STABLE AS $$
  SELECT p.node_id, p.parent_id, p.sort_order, p.snapshot, p.published_at, n.public_since
  FROM published_snapshots p JOIN content_nodes n ON n.id = p.node_id
  WHERE n.public_since <= instant
  UNION ALL
  SELECT p.node_id, (prior->>'parentId')::uuid, (prior->>'order')::integer, prior->'value',
         to_timestamp((prior->>'publishedAt')::bigint / 1000.0),
         to_timestamp((p.previous_publication->>'since')::bigint / 1000.0)
  FROM published_snapshots p JOIN content_nodes n ON n.id = p.node_id
  CROSS JOIN LATERAL (SELECT p.previous_publication->'snapshot' AS prior) outgoing
  WHERE n.public_since > instant AND p.previous_publication IS NOT NULL
$$;
