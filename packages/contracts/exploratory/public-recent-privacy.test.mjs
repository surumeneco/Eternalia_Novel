// AC-55: recent publication order and privacy are based on public snapshots.
// Exploratory domain verification; not CAT-generated test vectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createNode, editNode, newLibrary, publicRecent, publishNode, setVisibility } from '../dist/index.js';

const contentOf = (title, body = '') => ({ title, body, details: {} });

test('AC-55: recent ordering ignores unpublished draft edits and excludes hidden chapters', () => {
  const ids = Object.fromEntries(['series', 'volume', 'part', 'older', 'newer']
    .map(name => [name, randomUUID()]));
  let db = newLibrary();
  db = createNode(db, { id: ids.series, kind: 'series',
    content: contentOf('Series'), now: 1 });
  db = createNode(db, { id: ids.volume, kind: 'volume', parentId: ids.series,
    content: contentOf('Volume'), now: 2 });
  db = createNode(db, { id: ids.part, kind: 'part', parentId: ids.volume,
    content: contentOf('Part'), now: 3 });
  db = createNode(db, { id: ids.older, kind: 'chapter', parentId: ids.part,
    content: contentOf('Published older', 'old public text'), now: 4 });
  db = createNode(db, { id: ids.newer, kind: 'chapter', parentId: ids.part,
    content: contentOf('Published newer', 'new public text'), now: 5 });
  for (const id of [ids.series, ids.volume, ids.part]) db = publishNode(db, id, 1, 10);
  db = publishNode(db, ids.older, 1, 100);
  db = publishNode(db, ids.newer, 1, 200);
  const publicFeed = publicRecent(db, 400);
  assert.deepEqual(publicFeed.map(node => node.id), [ids.newer, ids.older]);
  assert.deepEqual(publicFeed.map(node => node.seriesId), [ids.series, ids.series],
    'every recent update must identify its publicly readable owning series');

  db = editNode(db, ids.older, 1, contentOf('Unpublished draft title', 'secret draft text'), 300);
  const recentAfterDraft = publicRecent(db, 400);
  assert.deepEqual(recentAfterDraft.map(node => node.id), [ids.newer, ids.older]);
  assert.equal(recentAfterDraft[1].content.title, 'Published older');
  assert.equal(recentAfterDraft[1].content.body, 'old public text');

  db = setVisibility(db, ids.newer, 1, false, null, 400);
  assert.deepEqual(publicRecent(db, 500).map(node => node.id), [ids.older]);
});

test('A-X02 / PB-06: all recent kinds use public series title, own start and public snapshot update, never draft metadata', () => {
  let db = newLibrary();
  function add(kind, parentId, title, publishedAt) {
    const id = randomUUID();
    db = createNode(db, { id, kind, parentId, content: contentOf(title), now: 100 });
    db = publishNode(db, id, 1, publishedAt);
    return id;
  }
  const series = add('series', null, 'Visible world', 100);
  const volume = add('volume', series, 'Volume', 100);
  const part = add('part', volume, 'Part', 100);
  const category = add('category', series, 'Category', 100);
  const tip = add('tip', category, 'Tip', 200);
  const language = add('language', series, 'Language', 100);
  const period = add('periodization', series, 'Period', 100);
  const kinds = [
    ['chapter', add('chapter', part, 'Chapter', 200)], ['tip', tip],
    ['tipSection', add('tipSection', tip, 'Section', 200)],
    ['word', add('word', language, 'Word', 200)], ['grammar', add('grammar', language, 'Grammar', 200)],
    ['event', add('event', period, 'Event', 200)],
  ];
  for (const [, id] of kinds) {
    db = setVisibility(db, id, 1, true, 500, 300);
    db = publishNode(db, id, 2, 700);
  }
  db = editNode(db, series, 1, contentOf('SECRET DRAFT WORLD'), 900);
  for (const [, id] of kinds) db = editNode(db, id, 2, contentOf('SECRET DRAFT ITEM'), 900);
  // Public start is inclusive; all six are absent before it, despite snapshot existence.
  assert.equal(publicRecent(db, 499, 50).length, 0);
  const feed = publicRecent(db, 1000, 50);
  assert.equal(feed.length, 6);
  for (const [kind,id] of kinds) {
    const item = feed.find(x => x.id === id);
    assert.ok(item);
    assert.equal(item.kind, kind);
    assert.equal(item.seriesId, series);
    assert.equal(item.seriesTitle, 'Visible world');
    assert.equal(item.publicSince, 500);
    assert.equal(item.publishedAt, 700);
  }
  assert.ok(!JSON.stringify(feed).includes('SECRET DRAFT'));
  assert.deepEqual(publicRecent(db, 1000, 1).map(n=>n.id), feed.slice(0,1).map(n=>n.id));
  // Only a new public root snapshot changes the visible series title.
  db = publishNode(db, series, 2, 1100);
  assert.ok(publicRecent(db, 1100, 50).every(item=>item.seriesTitle==='SECRET DRAFT WORLD'));
  db = setVisibility(db, series, 2, false, null, 1200);
  assert.deepEqual(publicRecent(db, 1200, 50), []);
});
