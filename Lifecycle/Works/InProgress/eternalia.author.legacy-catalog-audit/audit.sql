-- Migration 008: inventory unassigned Tag/Memo rows and their actual references.
-- Read-only diagnostic, not a migration. IDs only; do not infer ownership.
WITH legacy_tags AS (
  SELECT id FROM common_master_tags WHERE series_id IS NULL
), tip_draft AS (
  SELECT n.id AS source_id, s.id AS source_series_id, n.deleted_at IS NOT NULL AS source_deleted,
         s.deleted_at IS NOT NULL AS series_deleted, t.id::text AS tag_id
  FROM content_nodes n
  LEFT JOIN content_nodes c ON c.id = n.parent_id AND c.kind = 'category'
  LEFT JOIN content_nodes s ON s.id = c.parent_id AND s.kind = 'series'
  CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE((n.draft_content #>> '{details,tagIds}')::jsonb, '[]'::jsonb)) AS ref(tag_id)
  JOIN legacy_tags t ON t.id::text = lower(ref.tag_id)
  WHERE n.kind = 'tip'
), tip_published AS (
  SELECT n.id AS source_id, s.id AS source_series_id, n.deleted_at IS NOT NULL AS source_deleted,
         s.deleted_at IS NOT NULL AS series_deleted, t.id::text AS tag_id
  FROM published_snapshots p
  JOIN content_nodes n ON n.id = p.node_id AND n.kind = 'tip'
  LEFT JOIN content_nodes c ON c.id = p.parent_id AND c.kind = 'category'
  LEFT JOIN published_snapshots cp ON cp.node_id = c.id
  LEFT JOIN content_nodes s ON s.id = CASE WHEN cp.node_id IS NULL THEN c.parent_id ELSE cp.parent_id END
      AND s.kind = 'series'
  CROSS JOIN LATERAL jsonb_array_elements_text(COALESCE((p.snapshot #>> '{details,tagIds}')::jsonb, '[]'::jsonb)) AS ref(tag_id)
  JOIN legacy_tags t ON t.id::text = lower(ref.tag_id)
), memo_refs AS (
  SELECT m.id AS source_id, s.id AS source_series_id, m.deleted_at IS NOT NULL AS source_deleted,
         s.deleted_at IS NOT NULL AS series_deleted, ref.tag_id, t.id IS NOT NULL AS tag_found,
         t.series_id AS tag_series_id
  FROM author_memos m
  CROSS JOIN LATERAL jsonb_array_elements_text(m.tags) AS ref(tag_id)
  LEFT JOIN common_master_tags t ON t.id::text = lower(ref.tag_id)
  LEFT JOIN content_nodes s ON s.id = m.series_id AND s.kind = 'series'
  WHERE m.series_id IS NULL OR (t.id IS NOT NULL AND t.series_id IS NULL)
)
SELECT 'legacy-tag' AS section, id AS source_id, NULL::uuid AS source_series_id,
       NULL::boolean AS source_deleted, NULL::boolean AS series_deleted,
       id::text AS tag_id, TRUE AS tag_found, NULL::uuid AS tag_series_id
FROM legacy_tags
UNION ALL
SELECT 'legacy-memo', id, NULL, deleted_at IS NOT NULL, NULL, NULL, NULL, NULL
FROM author_memos WHERE series_id IS NULL
UNION ALL
SELECT 'tip-draft', source_id, source_series_id, source_deleted,
       CASE WHEN source_series_id IS NOT NULL THEN series_deleted END, tag_id, TRUE, NULL
FROM tip_draft
UNION ALL
SELECT 'tip-published', source_id, source_series_id, source_deleted,
       CASE WHEN source_series_id IS NOT NULL THEN series_deleted END, tag_id, TRUE, NULL
FROM tip_published
UNION ALL
SELECT 'memo-tag', source_id, source_series_id, source_deleted,
       CASE WHEN source_series_id IS NOT NULL THEN series_deleted END, tag_id, tag_found, tag_series_id
FROM memo_refs
ORDER BY section, source_id, tag_id;
