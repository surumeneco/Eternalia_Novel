// ST-04/ST-05/ST-09 integration: PostgreSQL and publication-boundary evidence.
// Independent exploratory verification; not a CAT-generated executable test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import {
  createNode, editNode, publishNode, setVisibility, toReader,
} from '@eternalia/contracts';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService } = require('../dist/postgres-library.service.js');
const { CommonMastersService } = require('../dist/common-masters.service.js');

const now = Date.UTC(2026, 9, 30, 12, 0, 0);
const content = (title, details = {}) => ({ title, body: '', details });

test('PostgreSQL persists tip tags and ordered related tips without exposing private references', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must identify a disposable migrated test database');
  const storage = new PostgresLibraryService();
  const masters = new CommonMastersService();
  let tagPerson, tagTravel;
  const ids = Object.fromEntries([
    'series', 'category', 'otherCategory', 'source', 'targetA', 'targetB',
    'foreignSeries', 'foreignCategory', 'foreignTip',
  ].map(key => [key, randomUUID()]));
  try {
    const group = 'tip-relations-' + randomUUID();
    await storage.mutate(previous => {
      let db = previous;
      for (const [id, kind, parentId, title] of [
        [ids.series, 'series', null, 'tip-test-world'],
        [ids.category, 'category', ids.series, 'tip-test-people'],
        [ids.otherCategory, 'category', ids.series, 'tip-test-places'],
        [ids.source, 'tip', ids.category, 'source'],
        [ids.targetA, 'tip', ids.otherCategory, 'first'],
        [ids.targetB, 'tip', ids.category, 'second'],
        [ids.foreignSeries, 'series', null, 'other-world'],
        [ids.foreignCategory, 'category', ids.foreignSeries, 'other-category'],
        [ids.foreignTip, 'tip', ids.foreignCategory, 'unrelated'],
      ]) {
        db = createNode(db, { id, kind, parentId, content: content(title), now });
      }
      for (const id of [
        ids.series, ids.category, ids.otherCategory, ids.source, ids.targetA,
        ids.foreignSeries, ids.foreignCategory, ids.foreignTip,
      ]) db = publishNode(db, id, 1, now);
      return db;
    });
    tagPerson = await masters.create('tags',{group,name:'人物',order:0},ids.series);
    tagTravel = await masters.create('tags',{group,name:'旅',order:1},ids.series);
    const snapshotBeforeEdit = toReader(await storage.read(), ids.source, now + 1);
    assert.equal(snapshotBeforeEdit.content.details.tags, undefined);

    const relatedTipIds = JSON.stringify([ids.targetB, ids.targetA]);
    await storage.mutate(db => editNode(
      db, ids.source, 2, content('source', {
        tagIds: JSON.stringify([tagPerson.id,tagTravel.id]),
        relatedTipIds,
      }), now + 2,
    ));
    let db = await storage.read();
    assert.equal(db.nodes.find(node => node.id === ids.source).draft.details.relatedTipIds, relatedTipIds);
    assert.equal(toReader(db, ids.source, now + 3).content.details.tags, undefined,
      'saving draft must not publish tags or relation changes');
    await assert.rejects(
      masters.remove('tags',tagPerson.id,tagPerson.revision,ids.series),
      error => error?.getStatus?.() === 409,
      'draft Tag ID reference must block catalog deletion');
    await assert.rejects(
      masters.edit('tags',tagPerson.id,{group:tagPerson.group,name:'new label',order:0,expectedRevision:tagPerson.revision},ids.series),
      error => error?.getStatus?.() === 409,
      'referenced catalog label cannot be renamed outside explicit publication');
    await assert.rejects(
      storage.mutate(previous => editNode(previous, ids.source, 3, content('source', {
        tagIds: JSON.stringify([randomUUID()]),relatedTipIds,
      }), now + 4)),
      error => error?.getStatus?.() === 400,
      'unknown Tag ID must be rejected before committing the draft');
    assert.equal((await storage.read()).nodes.find(node => node.id === ids.source).draft.details.tagIds,
      JSON.stringify([tagPerson.id,tagTravel.id]), 'invalid Tag ID write must rollback');

    await assert.rejects(
      storage.mutate(previous => editNode(previous, ids.source, 3, content('source', {
        tagIds: JSON.stringify([tagPerson.id]), relatedTipIds: JSON.stringify([ids.foreignTip]),
      }), now + 4)),
      err => err?.code === 'bad-request',
      'different series is forbidden even when both tips are published',
    );
    assert.equal((await storage.read()).nodes.find(node => node.id === ids.source)
      .draft.details.relatedTipIds, relatedTipIds, 'rejected transaction must not alter stored draft');

    await storage.mutate(previous => publishNode(previous, ids.source, 3, now + 5));
    db = await storage.read();
    let exposed = toReader(db, ids.source, now + 6);
    assert.equal(exposed.content.details.tags, '["人物","旅"]');
    assert.equal(exposed.content.details.tagIds, undefined, 'internal catalog IDs never enter the reader response');
    await assert.rejects(masters.remove('tags',tagPerson.id,tagPerson.revision,ids.series),
      error => error?.getStatus?.() === 409, 'published Tag ID reference must also block deletion');
    assert.equal(exposed.content.details.relatedTipIds, undefined,
      'raw private IDs are never returned');
    assert.deepEqual(JSON.parse(exposed.content.details.relatedTips), [
      { id: ids.targetA, title: 'first' },
    ], 'unpublished targetB must remain absent even when first in author order');

    await storage.mutate(previous => publishNode(previous, ids.targetB, 1, now + 7));
    exposed = toReader(await storage.read(), ids.source, now + 8);
    assert.deepEqual(JSON.parse(exposed.content.details.relatedTips), [
      { id: ids.targetB, title: 'second' },
      { id: ids.targetA, title: 'first' },
    ], 'author relation order must survive persistence and publication');

    await storage.mutate(previous => setVisibility(
      previous, ids.otherCategory, 2, false, null, now + 9,
    ));
    exposed = toReader(await storage.read(), ids.source, now + 10);
    assert.deepEqual(JSON.parse(exposed.content.details.relatedTips), [
      { id: ids.targetB, title: 'second' },
    ], 'nonpublic ancestor suppresses a related tip');
  } finally {
    await masters.onModuleDestroy();
    await storage.onModuleDestroy();
  }
});
 
test('distinct groups cannot share a Tag name, and valid names retain publication order and private ID references', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must identify a disposable migrated test database');
  const storage = new PostgresLibraryService();
  const masters = new CommonMastersService();
  const series = randomUUID(), category = randomUUID(), tip = randomUUID();
  const group = 'same-label-' + randomUUID();
  try {
    await storage.mutate(previous => createNode(previous,{id:series,kind:'series',parentId:null,content:content('same-label-world'),now}));
    const a = await masters.create('tags',{group:group+'-a',name:'共有名',order:0},series);
    await assert.rejects(masters.create('tags',{group:group+'-b',name:'共有名',order:0},series),
      e=>e.status===409 && e.getResponse().code==='duplicate-tag-name');
    const b = await masters.create('tags',{group:group+'-b',name:'別名',order:0},series);
    assert.notEqual(a.id,b.id);
    await storage.mutate(previous => {
      let db = previous;
      db = createNode(db,{id:category,kind:'category',parentId:series,content:content('same-label-category'),now});
      db = createNode(db,{id:tip,kind:'tip',parentId:category,content:content('same-label-tip',{
        tagIds:JSON.stringify([a.id,b.id]),
      }),now});
      for (const id of [series,category,tip]) db=publishNode(db,id,1,now);
      return db;
    });
    const db = await storage.read();
    const stored = db.nodes.find(node=>node.id===tip);
    assert.deepEqual(JSON.parse(stored.draft.details.tagIds),[a.id,b.id]);
    assert.deepEqual(JSON.parse(stored.published.value.details.tagIds),[a.id,b.id]);
    const reader = toReader(db,tip,now+1);
    assert.deepEqual(JSON.parse(reader.content.details.tags),['共有名','別名']);
    assert.equal(reader.content.details.tagIds,undefined);
    for (const tag of [a,b]) {
      await assert.rejects(masters.remove('tags',tag.id,tag.revision,series),
        error=>error?.getStatus?.()===409);
    }
  } finally {
    await masters.onModuleDestroy();
    await storage.onModuleDestroy();
  }
});
