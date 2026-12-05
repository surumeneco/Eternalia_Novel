"""Reproduce legacy-catalog audit against an empty disposable PostgreSQL only."""
import csv
import io
import json
import os
import subprocess
from pathlib import Path
from uuid import UUID

if os.environ.get('LEGACY_AUDIT_DISPOSABLE_DB') != '1':
    raise SystemExit('Explicit disposable database required')


def psql(*args, stdin=None):
    return subprocess.run(['psql', '-X', '-q', '-v', 'ON_ERROR_STOP=1', *args],
                          input=stdin, text=True, check=True, capture_output=True).stdout


assert psql('-Atc', '''SELECT (SELECT count(*) FROM content_nodes) +
  (SELECT count(*) FROM published_snapshots) + (SELECT count(*) FROM common_master_tags) +
  (SELECT count(*) FROM author_memos)''').strip() == '0', 'database must be empty'


def uid(i):
    return str(UUID(int=i))


def q(s):
    return "'" + s.replace("'", "''") + "'"


def content(tags=()):
    return q(json.dumps({'title': 'PRIVATE_TITLE', 'body': 'PRIVATE_BODY',
                         'details': {'tagIds': json.dumps(list(tags))}})) + '::jsonb'


s1, s2, c1, c2, tip1, tip2, t1, t2, scoped, memo1, memo2, memo3, missing = map(uid, range(1, 14))
values = []
for id_, kind, parent, tags, deleted in [(s1, 'series', None, [], False), (s2, 'series', None, [], True),
    (c1, 'category', s1, [], False), (c2, 'category', s2, [], False),
    (tip1, 'tip', c1, [t1], False), (tip2, 'tip', c2, [], True)]:
    values.append(f"({q(id_)},{q(kind)},{q(parent) if parent else 'NULL'},{content(tags)},1,{'now()' if deleted else 'NULL'})")
fixture = 'BEGIN;\nINSERT INTO content_nodes(id,kind,parent_id,draft_content,draft_revision,deleted_at) VALUES ' + ',\n'.join(values) + ';\n'
# Tip2's held snapshot is retained although it and its series are deleted and not public.
fixture += f"INSERT INTO published_snapshots(node_id,source_draft_revision,snapshot,published_at,parent_id,sort_order) VALUES ({q(tip2)},1,{content([t1])},now(),{q(c2)},0);\n"
fixture += f"INSERT INTO common_master_tags(id,group_name,name,series_id) VALUES ({q(t1)},'g','old1',NULL),({q(t2)},'g','old2',NULL),({q(scoped)},'g','scoped',{q(s1)});\n"
for memo, owner, tags, deleted in [(memo1, None, [t1, scoped, missing], False), (memo2, None, [], True), (memo3, s1, [t1, scoped], False)]:
    fixture += f"INSERT INTO author_memos(id,title,body,tags,series_id,deleted_at) VALUES ({q(memo)},'PRIVATE_MEMO','PRIVATE_BODY',{q(json.dumps(tags))}::jsonb,{q(owner) if owner else 'NULL'},{'now()' if deleted else 'NULL'});\n"
psql(stdin=fixture+'COMMIT;')

# Enforce read-only execution on the same connection as the real query.
result = psql('--csv', '-c', 'SET default_transaction_read_only = on', '-f', str(Path(__file__).with_name('audit.sql')))
assert 'PRIVATE_' not in result, 'audit discloses private content'
rows = list(csv.DictReader(io.StringIO(result)))
actual = {(r['section'], r['source_id'], r['source_series_id'], r['source_deleted'],
           r['series_deleted'], r['tag_id'], r['tag_found'], r['tag_series_id']) for r in rows}
expected = {
    ('legacy-tag',t1,'','','',t1,'t',''), ('legacy-tag',t2,'','','',t2,'t',''),
    ('legacy-memo',memo1,'','f','','','',''), ('legacy-memo',memo2,'','t','','','',''),
    ('tip-draft',tip1,s1,'f','f',t1,'t',''), ('tip-published',tip2,s2,'t','t',t1,'t',''),
    ('memo-tag',memo1,'','f','',t1,'t',''), ('memo-tag',memo1,'','f','',scoped,'t',s1),
    ('memo-tag',memo1,'','f','',missing,'f',''), ('memo-tag',memo3,s1,'f','f',t1,'t',''),
}
assert len(rows) == len(expected) and actual == expected, f'Unexpected audit rows: {actual ^ expected}'
print(f'PASS: {len(rows)} exact inventory/reference rows; read-only transaction; no private content')
