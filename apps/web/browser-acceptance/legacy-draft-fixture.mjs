import assert from 'node:assert/strict';
import pg from 'pg';

// Exercise over-fetch protection on legacy data even though the author API
// now rejects unknown details. Only modify rows created for this test.
export async function seedLegacyNotes(notes) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const database=new URL(process.env.DATABASE_URL);
  assert.ok(['127.0.0.1','localhost'].includes(database.hostname));
  assert.equal(database.pathname,'/eternalia_http');
  const db=new pg.Client({connectionString:database.href});
  await db.connect();
  try {
    const changed=await db.query(`UPDATE content_nodes n SET draft_content =
      jsonb_set(n.draft_content, '{details,note}', to_jsonb(entry.value))
      FROM jsonb_each_text($1::jsonb) AS entry
      WHERE n.id=entry.key::uuid AND NOT (n.draft_content->'details' ? 'note')`,[JSON.stringify(notes)]);
    assert.equal(changed.rowCount,Object.keys(notes).length);
  } finally {await db.end();}
}
