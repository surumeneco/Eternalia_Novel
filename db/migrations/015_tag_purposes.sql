-- The previous groups were free text. Even a coincidentally matching string
-- carries no authority to convert a private memo association into a setting.
ALTER TABLE common_master_tags DROP CONSTRAINT common_master_tags_series_name_idx;
UPDATE common_master_tags SET group_name=NULL,revision=revision+1;

-- The migration transaction rolls back the entire conversion on a collision.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM common_master_tags GROUP BY series_id,
             btrim(name,E' \t\n\r\f\013' || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
             HAVING count(*)>1) THEN
    RAISE EXCEPTION 'Existing tag names in a series collide after trimming. Review duplicates before retrying.'
      USING ERRCODE='23P01';
  END IF;
END $$;
-- Fixed-width UUID and a delimiter before the unbounded name. Exclusion
-- rechecks equality on collisions and works for very long author labels.
ALTER TABLE common_master_tags ADD CONSTRAINT common_master_tags_series_name_idx
  EXCLUDE USING hash ((series_id::text || coalesce(group_name,'') || ':' ||
    btrim(name,E' \t\n\r\f\013' || U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')) WITH =);

-- Both persisted fields store the ordered array as a string in details.
CREATE FUNCTION replace_tip_tag(data jsonb, old_id text, new_id text)
RETURNS jsonb LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT CASE WHEN (data #>> '{details,tagIds}')::jsonb ? old_id
    THEN jsonb_set(data,'{details,tagIds}',to_jsonb(replace(data #>> '{details,tagIds}',
          '"' || old_id || '"','"' || new_id || '"')))
    ELSE data END
$$;
