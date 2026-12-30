// Exploratory tests; not CAT normative TestModel or generated Green evidence.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { AuthorMemosService, validateMemo } = require('../dist/author-memos.service.js');
const { CommonMastersService } = require('../dist/common-masters.service.js');
const { Pool } = require('pg');

test('memo validation requires distinct stable Tag IDs rather than legacy label strings', () => {
  const id = crypto.randomUUID();
  assert.deepEqual(validateMemo({title:' 資料 ',body:'本文',tags:[id]}),{
    title:'資料',body:'本文',tags:[id],
  });
  assert.throws(() => validateMemo({title:'資料',body:'',tags:[id,id]}));
  assert.throws(() => validateMemo({title:'資料',body:'',tags:['旧タグ名']}));
  assert.throws(() => validateMemo({title:'',body:'',tags:[]}));
  assert.throws(() => validateMemo({title:'資料',body:'',tags:['X'.repeat(51)]}));
});

test('author notes remain persisted and revision conflicts reject stale writes', async () => {
  assert.ok(process.env.DATABASE_URL,'DATABASE_URL must be set');
  const memos = new AuthorMemosService();
  const masters = new CommonMastersService();
  const db = new Pool({connectionString:process.env.DATABASE_URL});
  const group = 'memo-test-' + crypto.randomUUID();
  const seriesId=crypto.randomUUID();
  let first, second, created;
  try {
    await db.query("INSERT INTO content_nodes(id,kind,parent_id,draft_content,draft_revision) VALUES ($1,'series',NULL,$2,1)",[seriesId,JSON.stringify({title:group,body:'',details:{}})]);
    first = await masters.create('tags',{group:'memo',name:'資料',order:0},seriesId);
    second = await masters.create('tags',{group:'memo',name:'語彙',order:1},seriesId);
    const title = 'memo-' + crypto.randomUUID();
    await assert.rejects(
      memos.create({title,body:'reject-unknown-tag',tags:[crypto.randomUUID()]},seriesId),
      error => error?.getStatus?.() === 400,
      'memo cannot attach unregistered Tag UUIDs');
    created = await memos.create({title,body:'初稿',tags:[first.id]},seriesId);
    assert.equal(created.revision,1);
    const saved = (await memos.list(seriesId)).find(item => item.id === created.id);
    assert.equal(saved?.body,'初稿');
    assert.deepEqual(saved?.tags,[first.id]);
    const edited = await memos.edit(created.id,1,{title,body:'改訂版',tags:[second.id]},seriesId);
    assert.equal(edited.revision,2);
    assert.deepEqual((await memos.list(seriesId)).find(item => item.id === created.id)?.tags,[second.id]);
    await assert.rejects(memos.edit(created.id,1,{title,body:'競合',tags:[]},seriesId),
      error => error?.getStatus?.() === 409);
  } finally {
    if (created) await db.query('DELETE FROM author_memos WHERE id=$1',[created.id]);
    for (const tag of [first,second].filter(Boolean)) {
      await masters.remove('tags',tag.id,tag.revision,seriesId);
    }
    await db.query('DELETE FROM content_nodes WHERE id=$1',[seriesId]);
    await db.end();
    await masters.onModuleDestroy();
    await memos.onModuleDestroy();
  }
});

// Real database scenarios shared with the source-bound CAT driver.
for (const condition of ['一覧所属分離','タグ一意性','越境書込み拒否','メモ論理削除','シリーズ削除保護','所属不正']) {
  test('series catalog: '+condition, async () => {
    const {observeCatalog}=await import('../../../Lifecycle/Works/InProgress/eternalia.author.series-catalog/CAT/Generated/catalog-observer.mjs');
    assert.deepEqual(await observeCatalog(condition),{'出力.応答一致':true,'出力.永続状態一致':true});
  });
}

// Keep the cutover's real schema/route/service observations in ordinary DB regression.
test('series catalog: mandatory ownership, retired API and preserved scoped behavior', async () => {
  const {observeCutover}=await import('../../../Lifecycle/Works/InProgress/eternalia.author.catalog-cutover/CAT/Generated/cutover-observer.mjs');
  const observed=await observeCutover();
  assert.deepEqual(observed,{'出力.DB所属必須':true,'出力.未所属操作拒否':true,'出力.旧API廃止':true,'出力.系列契約維持':true,'出力.全体区分維持':true});
});
