-- Preserve current reader ordering before separating draft and public ranks.
ALTER TABLE published_snapshots ADD COLUMN sort_order INTEGER;
UPDATE published_snapshots AS p SET sort_order = n.sort_order
FROM content_nodes AS n WHERE n.id = p.node_id;
ALTER TABLE published_snapshots ALTER COLUMN sort_order SET NOT NULL;
ALTER TABLE published_snapshots ADD CONSTRAINT published_snapshots_sort_order_nonnegative CHECK (sort_order >= 0);
