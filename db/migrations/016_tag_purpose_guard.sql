-- Previously migrated databases already have assigned tags. Preserve their
-- purpose, identity, revision and references. The old validated CHECK made
-- the supplemental flag exactly equivalent to group_name IS NULL.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_attribute
             WHERE attrelid='common_master_tags'::regclass
               AND attname='legacy_unassigned' AND NOT attisdropped) THEN
    IF EXISTS (SELECT 1 FROM common_master_tags
               WHERE legacy_unassigned IS DISTINCT FROM (group_name IS NULL)) THEN
      RAISE EXCEPTION 'Inconsistent legacy tag purpose. Check tag assignments before retrying.';
    END IF;
    ALTER TABLE common_master_tags DROP CONSTRAINT tag_purpose_required,
      DROP COLUMN legacy_unassigned;
  END IF;
END $$;

-- PostgreSQL checks every new or modified row. Previously unassigned tags
-- can remain untouched until the author explicitly chooses a purpose.
ALTER TABLE common_master_tags ADD CONSTRAINT tag_purpose_required
  CHECK (group_name IS NOT NULL AND group_name IN ('tip','memo')) NOT VALID;
