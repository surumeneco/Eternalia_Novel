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
    tagPerson = await masters.create('tags',{group:'tip',name:'人物',order:0},ids.series);
    tagTravel = await masters.create('tags',{group:'tip',name:'旅',order:1},ids.series);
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
 
test('tags for the same purpose cannot share a name, and valid names retain publication order and private ID references', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL must identify a disposable migrated test database');
  const storage = new PostgresLibraryService();
  const masters = new CommonMastersService();
  const series = randomUUID(), category = randomUUID(), tip = randomUUID();
  const group = 'same-label-' + randomUUID();
  try {
    await storage.mutate(previous => createNode(previous,{id:series,kind:'series',parentId:null,content:content('same-label-world'),now}));
    const a = await masters.create('tags',{group:'tip',name:'共有名',order:0},series);
    await assert.rejects(masters.create('tags',{group:'tip',name:'共有名',order:0},series),
      e=>e.status===409 && e.getResponse().code==='duplicate-tag-name');
    const b = await masters.create('tags',{group:'tip',name:'別名',order:0},series);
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

for(const keep of ['tip','memo'])test('CM-12: split shared legacy references and retain '+keep+' identity atomically',async()=>{
  const db=new (require('pg').Pool)({connectionString:process.env.DATABASE_URL});
  const memos=new (require('../dist/author-memos.service.js').AuthorMemosService)();
  const svc=new CommonMastersService(), repo=new PostgresLibraryService();
  const [series,cat,tip]=[randomUUID(),randomUUID(),randomUUID()];
  try {
    await repo.mutate(prev=>createNode(prev,{id:series,kind:'series',parentId:null,content:content('Split'),now}));
    const old=await svc.create('tags',{group:'tip',name:'地名',order:1},series);
    const a=await svc.create('tags',{group:'tip',name:'地図',order:2},series);
    const b=await svc.create('tags',{group:'memo',name:'地図',order:2},series);
    const createTip=id=>repo.mutate(prev=>{
      let next=createNode(prev,{id:cat,kind:'category',parentId:series,content:content('分類'),now});
      next=createNode(next,{id:tip,kind:'tip',parentId:cat,content:content('国',{tagIds:JSON.stringify([a.id,id])}),now});
      for(const n of [series,cat,tip])next=publishNode(next,n,1,now);
      return next;
    });
    await assert.rejects(createTip(b.id),e=>e.status===400);
    await createTip(old.id);
    const memo={title:'記録',body:'notes',tags:[old.id,b.id]};
    await assert.rejects(memos.create(memo,series),e=>e.status===400);
    // Simulate the associations present before migration 015.
    const m=await memos.create({...memo,tags:[b.id]},series);
    await db.query('UPDATE common_master_tags SET group_name=NULL,legacy_unassigned=true WHERE id=$1',[old.id]);
    await db.query('UPDATE author_memos SET tags=$1 WHERE id=$2',[JSON.stringify(memo.tags),m.id]);
    await assert.rejects(memos.create(memo,series),e=>e.status===400);
    await memos.edit(m.id,1,memo,series);
    const assign=()=>svc.edit('tags',old.id,{group:keep,expectedRevision:1,name:'地名',order:1},series);
    const collision=await svc.create('tags',{group:'memo',name:'地名',order:0},series);
    await assert.rejects(assign(),e=>e.status===409);
    assert.deepEqual((await memos.get(m.id,series)).tags,memo.tags);
    assert.equal((await svc.list('tags',series)).find(t=>t.id===old.id).group,null);
    await svc.remove('tags',collision.id,1,series);
    await assign();
    const both=(await svc.list('tags',series)).filter(x=>x.name==='地名');
    const usedBy=purpose=>both.find(t=>t.group===purpose).id;
    assert.equal(usedBy(keep),old.id);
    assert.notEqual(usedBy('tip'),usedBy('memo'));
    assert.deepEqual((await memos.get(m.id,series)).tags,[usedBy('memo'),b.id]);
    const node=(await repo.read()).nodes.find(n=>n.id===tip);
    for(const value of [node.draft,node.published.value])
      assert.deepEqual(JSON.parse(value.details.tagIds),[a.id,usedBy('tip')]);
    assert.deepEqual(JSON.parse(node.published.value.details.tags),['地図','地名']);
    await assert.rejects(assign(),e=>e.status===409);
  }finally{
    await db.query('DELETE FROM author_memos WHERE series_id=$1',[series]);
    await db.query('DELETE FROM common_master_tags WHERE series_id=$1',[series]);
    await db.query('DELETE FROM published_snapshots WHERE node_id=ANY($1::uuid[])',[[series,cat,tip]]);
    await db.query('DELETE FROM content_nodes WHERE id=ANY($1::uuid[])',[[series,cat,tip]]);
    await Promise.all([db.end(),memos.onModuleDestroy(),repo.onModuleDestroy(),svc.onModuleDestroy()]);
  }
});
