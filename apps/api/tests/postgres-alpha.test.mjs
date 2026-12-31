// Exploratory integration evidence, NOT CAT normative gate closure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { createNode, editNode, moveTip, publishNode, setVisibility, publicSeries, publicTree, toReader, reorderSiblings, projectAdminEditorContext } from '@eternalia/contracts';

const require = createRequire(import.meta.url);
require('reflect-metadata');
const { PostgresLibraryService } = require('../dist/postgres-library.service.js');

test('PostgreSQL persists draft and independent published snapshot across reads', async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL required; run migrations first');
  const repository = new PostgresLibraryService();
  const id = randomUUID();
  const now = Date.UTC(2026, 9, 29);
  try {
    await repository.mutate(db => createNode(db, {
      id, kind:'series', content:{title:'初稿',body:'最初の内容',details:{}}, now,
    }));
    assert.equal((await repository.read()).nodes.find(n => n.id === id)?.draft.title,'初稿');
    assert.equal(publicSeries(await repository.read(),now+1).find(n => n.id === id),undefined);

    await repository.mutate(db => publishNode(db,id,1,now));
    assert.equal(publicSeries(await repository.read(),now+1).find(n => n.id === id)?.content.title,'初稿');

    await repository.mutate(db => editNode(db,id,2,{
      title:'第二稿',body:'公開前の新しい下書き',details:{},
    },now+1000));
    const second = await repository.read();
    assert.equal(second.nodes.find(n => n.id === id)?.draft.title,'第二稿');
    assert.equal(toReader(second,id,now+2000)?.content.title,'初稿','draft must not leak');

    await repository.mutate(db => publishNode(db,id,3,now+2000));
    assert.equal(toReader(await repository.read(),id,now+3000)?.content.title,'第二稿');

    await repository.mutate(db => setVisibility(db,id,4,false,null,now+3000));
    assert.equal(toReader(await repository.read(),id,now+4000),null,'non-public must be hidden');

    await assert.rejects(
      repository.mutate(db => editNode(db,id,1,{title:'古い版',body:'',details:{}},now+5000)),
      err => err?.code === 'conflict',
    );
  } finally {
    await repository.onModuleDestroy();
  }
});

test('PostgreSQL advisory lock serializes competing edits of the same draft', async () => {
  const repository = new PostgresLibraryService();
  const id = randomUUID(), now = Date.UTC(2026,9,29);
  try {
    await repository.mutate(db => createNode(db,{
      id,kind:'series',content:{title:'同時編集',body:'',details:{}},now,
    }));
    const results = await Promise.allSettled([
      repository.mutate(db => editNode(db,id,1,{title:'A',body:'',details:{}},now+1)),
      repository.mutate(db => editNode(db,id,1,{title:'B',body:'',details:{}},now+2)),
    ]);
    assert.equal(results.filter(r => r.status === 'fulfilled').length,1);
    assert.equal(results.filter(r => r.status === 'rejected' && r.reason?.code === 'conflict').length,1);
  } finally {
    await repository.onModuleDestroy();
  }
});

test('PostgreSQL preserves separate word senses and published source references while denying hidden targets', async () => {
  const repository = new PostgresLibraryService();
  const seriesId=randomUUID(), sourceLanguageId=randomUUID(), targetLanguageId=randomUUID();
  const sourceWordId=randomUUID(), targetWordId=randomUUID();
  const senseA=randomUUID(), senseB=randomUUID(), nounId=randomUUID();
  const now=Date.UTC(2026,9,29);
  const data = title => ({title,body:'',details:{}});
  const meanings=[
    {id:senseA,partOfSpeechId:nounId,definition:'第1義',etymologies:[
      {id:randomUUID(),languageId:sourceLanguageId,wordId:sourceWordId,note:'元の語'},
    ]},
    {id:senseB,partOfSpeechId:nounId,definition:'第2義',etymologies:[]},
  ];
  try {
    for(const [id,kind,parentId,title,details] of [
      [seriesId,'series',null,'保存テスト',{}],
      [sourceLanguageId,'language',seriesId,'原語',{}],
      [targetLanguageId,'language',seriesId,'対象語',{wordClasses:JSON.stringify([{id:nounId,name:'名詞',description:''}])}],
      [sourceWordId,'word',sourceLanguageId,'原形',{}],
      [targetWordId,'word',targetLanguageId,'新語',{meanings:JSON.stringify(meanings)}],
    ]) {
      await repository.mutate(db => createNode(db,{
        id,kind,parentId,content:{...data(title),details},now,
      }));
    }
    for(const id of [seriesId,sourceLanguageId,targetLanguageId,sourceWordId,targetWordId]) {
      await repository.mutate(db => {
        const revision=db.nodes.find(node=>node.id===id).revision;
        return publishNode(db,id,revision,now);
      });
    }
    const initial=toReader(await repository.read(),targetWordId,now+1);
    assert.equal(JSON.parse(initial.content.details.meanings).length,2);
    const source=JSON.parse(initial.content.details.meanings)[0].etymologies[0];
    assert.equal(source.wordTitle,'原形');
    await repository.mutate(db => setVisibility(
      db,sourceWordId,db.nodes.find(node=>node.id===sourceWordId).revision,false,null,now+2,
    ));
    const reloaded=await repository.read();
    const hidden=JSON.parse(toReader(reloaded,targetWordId,now+3).content.details.meanings);
    assert.equal(hidden[0].etymologies[0].wordId,sourceWordId);
    assert.equal(hidden[0].etymologies[0].wordTitle,'原形');
    assert.equal(hidden[0].etymologies[0].note,'元の語');
    assert.equal(hidden[1].id,senseB);
    assert.equal(toReader(reloaded,sourceWordId,now+3),null);
    assert.equal(reloaded.nodes.find(node=>node.id===targetWordId).draft.details.meanings,JSON.stringify(meanings));
    assert.deepEqual(reloaded.nodes.find(node=>node.id===targetWordId).published.value.etymologySpellings,{[`${senseA}/${meanings[0].etymologies[0].id}`]:'原形'});
  } finally {
    await repository.onModuleDestroy();
  }
});

test('PostgreSQL persists explicitly reordered sibling order and detects stale batch revision', async () => {
  const repository=new PostgresLibraryService();
  const seriesId=randomUUID(),a=randomUUID(),b=randomUUID(),now=Date.UTC(2026,9,29);
  try {
    await repository.mutate(db=>{
      let next=createNode(db,{id:seriesId,kind:'series',content:{title:'order-series',body:'',details:{}},now});
      for(const [id,title] of [[a,'A'],[b,'B']]) next=createNode(next,{
        id,kind:'volume',parentId:seriesId,content:{title,body:'',details:{}},now,
      });
      for(const id of [seriesId,a,b]) next=publishNode(next,id,1,now);
      return next;
    });
    await repository.mutate(db=>reorderSiblings(db,{
      parentId:seriesId,kind:'volume',orderedIds:[b,a],
      expectedRevisions:{[a]:2,[b]:2},
    },now+1));
    const loaded=await repository.read();
    assert.deepEqual(publicTree(loaded,seriesId,now+2).filter(n=>n.kind==='volume')
      .map(n=>n.id),[b,a]);
    await assert.rejects(repository.mutate(db=>reorderSiblings(db,{
      parentId:seriesId,kind:'volume',orderedIds:[a,b],
      expectedRevisions:{[a]:2,[b]:2},
    },now+2)),e=>e.code==='conflict');
  } finally { await repository.onModuleDestroy(); }
});


test('PostgreSQL keeps homographic words distinct across languages and series', async () => {
  const repository = new PostgresLibraryService();
  const [seriesA, seriesB, languageA1, languageA2, languageB1, wordA1, wordA2, wordB1] =
    Array.from({ length: 8 }, () => randomUUID());
  const now = Date.UTC(2026, 9, 29);
  const nodes = [
    [seriesA, 'series', null, '世界A', ''],
    [seriesB, 'series', null, '世界B', ''],
    [languageA1, 'language', seriesA, '言語1', ''],
    [languageA2, 'language', seriesA, '言語2', ''],
    [languageB1, 'language', seriesB, '言語1', ''],
    [wordA1, 'word', languageA1, '同綴語', '言語A1の意味'],
    [wordA2, 'word', languageA2, '同綴語', '言語A2の意味'],
    [wordB1, 'word', languageB1, '同綴語', '言語B1の意味'],
  ];
  try {
    const classes = new Map([languageA1, languageA2, languageB1].map(id => [id, randomUUID()]));
    for (const [id, kind, parentId, title, definition] of nodes) {
      const details = kind === 'language' ? { wordClasses: JSON.stringify([{ id: classes.get(id), name: '名詞', description: '' }]) }
        : kind === 'word' ? { meanings: JSON.stringify([{ id: randomUUID(), partOfSpeechId: classes.get(parentId), definition, etymologies: [] }]) } : {};
      await repository.mutate(db => createNode(db, {
        id, kind, parentId, content: { title, details }, now,
      }));
    }
    for (const [id] of nodes) {
      await repository.mutate(db => publishNode(db, id, 1, now));
    }
    const library = await repository.read();
    const read = { mode:'edit', seriesId:seriesA, kind:'word', id:wordA1 };
    // The first sense may have a part of speech but no usable definition.
    const original = library.nodes.find(node => node.id === wordA2);
    const senses = JSON.parse(original.draft.details.meanings);
    senses.unshift({ ...senses[0], id:randomUUID(), definition:' \t　' });
    await repository.mutate(db => editNode(db, wordA2, original.revision, {
      title:original.draft.title, details:{ meanings:JSON.stringify(senses) },
    }, now + 1));
    const { origins } = await repository.readWordInput(seriesA, languageA1, 'origins');
    assert.deepEqual(origins.find(n => n.id === wordA2), {
      id:wordA2, title:'同綴語', parentId:languageA2, definition:'言語A2の意味',
    });
    assert.ok(!origins.some(n => n.id === wordB1));
    for (const context of [projectAdminEditorContext(await repository.read(), read), await repository.readAdminEditorContext(read)]) {
      assert.deepEqual(context.find(n => n.id === wordA2).draft,
        {title:'同綴語', details:{definition:'言語A2の意味'}});
      assert.ok(!context.some(n => n.id === wordB1));
    }
    const wordsA = publicTree(library, seriesA, now + 1).filter(node => node.kind === 'word');
    const wordsB = publicTree(library, seriesB, now + 1).filter(node => node.kind === 'word');
    assert.deepEqual(new Set(wordsA.map(node => node.id)), new Set([wordA1, wordA2]),
      'same spelling must not merge distinct words in a series');
    assert.deepEqual(new Set(wordsB.map(node => node.id)), new Set([wordB1]),
      'series filtering must not import a homograph from another series');
    for (const [id, parentId, definition] of [
      [wordA1, languageA1, '言語A1の意味'],
      [wordA2, languageA2, '言語A2の意味'],
      [wordB1, languageB1, '言語B1の意味'],
    ]) {
      const word = toReader(library, id, now + 1);
      assert.equal(word?.parentId, parentId);
      assert.equal(word?.content.title, '同綴語');
      assert.equal(JSON.parse(word.content.details.meanings)[0].definition, definition);
      assert.equal(Object.hasOwn(word.content, 'body'), false);
      const stored = library.nodes.find(n => n.id === id);
      for (const data of [stored.draft, stored.published.value]) assert.equal(Object.hasOwn(data, 'body'), false);
    }
    await repository.mutate(db => setVisibility(db, seriesB, 2, false, null, now + 2));
    const hidden = await repository.read();
    assert.deepEqual(publicTree(hidden, seriesB, now + 3), []);
    assert.deepEqual(new Set(publicTree(hidden, seriesA, now + 3)
      .filter(node => node.kind === 'word').map(node => node.id)), new Set([wordA1, wordA2]));
  } finally {
    await repository.onModuleDestroy();
  }
});


test('A-BE08: PostgreSQL reload preserves independent Tip draft and public order across move/reorder/publish', async () => {
  const repository = new PostgresLibraryService();
  const [series, a, b, x, y, z] = Array.from({length:6}, () => randomUUID());
  const now=Date.UTC(2026,9,29);
  const row=(db,id)=>db.nodes.find(n=>n.id===id);
  try {
    await repository.mutate(db=>{
      let next=db;
      for (const [id,kind,parentId] of [[series,'series',null],[a,'category',series],[b,'category',series],[x,'tip',a],[y,'tip',a],[z,'tip',b]]) {
        next=createNode(next,{id,kind,parentId,content:{title:id,body:'',details:{}},now});
        next=publishNode(next,id,1,now);
      }
      return next;
    });
    await repository.mutate(db=>moveTip(db,y,row(db,y).revision,b,now+1));
    let loaded=await repository.read();
    assert.equal(row(loaded,y).order,1);
    assert.equal(row(loaded,y).published.order,1);
    assert.equal(toReader(loaded,y,now+2).parentId,a);
    await repository.mutate(db=>reorderSiblings(db,{parentId:b,kind:'tip',orderedIds:[y,z],expectedRevisions:{[y]:row(db,y).revision,[z]:row(db,z).revision}},now+2));
    loaded=await repository.read();
    assert.equal(row(loaded,y).order,0);
    assert.equal(toReader(loaded,y,now+3).order,1);
    assert.equal(toReader(loaded,y,now+3).parentId,a);
    await repository.mutate(db=>publishNode(db,y,row(db,y).revision,now+3));
    loaded=await repository.read();
    assert.equal(toReader(loaded,y,now+4).parentId,b);
    assert.deepEqual(publicTree(loaded,series,now+4).filter(n=>n.kind==='tip'&&n.parentId===b).map(n=>[n.id,n.order]),[[z,1],[y,2]]);
    assert.equal(toReader(loaded,x,now+4).order,0);
  } finally { await repository.onModuleDestroy(); }
});

test('A-BE08: migration 007 backfills existing published ranks without changing legacy data', async () => {
  const { readFile } = await import('node:fs/promises');
  const { Client } = require('pg');
  assert.ok(process.env.DATABASE_URL, 'disposable PostgreSQL test database required');
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  const schema = 'migration_test_' + randomUUID().replaceAll('-', '');
  await client.connect();
  try {
    await client.query('BEGIN');
    // An isolated, transactional schema recreates the pre-007 storage.
    // No application tables, existing user records, or migration ledger are touched.
    await client.query('CREATE SCHEMA ' + schema);
    await client.query('SET LOCAL search_path TO ' + schema);
    for (const file of ['001_library.sql', '002_auth.sql', '003_author_memos.sql',
      '004_published_parent.sql', '005_soft_delete.sql', '006_common_masters.sql']) {
      await client.query(await readFile(new URL('../../../db/migrations/' + file, import.meta.url), 'utf8'));
    }
    const [series, oldCategory, newCategory, moved, deleted, hidden, unpublished] =
      Array.from({ length: 7 }, () => randomUUID());
    const data = (title) => ({ title, body: '本文', details: {} });
    for (const [id, kind, parent, rank, visible, deletedAt] of [
      [series, 'series', null, 0, true, null],
      [oldCategory, 'category', series, 0, true, null],
      [newCategory, 'category', series, 1, true, null],
      [moved, 'tip', newCategory, 9, true, null],
      [deleted, 'tip', oldCategory, 9, false, '2026-10-29T00:00:00Z'],
      [hidden, 'tip', newCategory, 2147483647, false, null],
      [unpublished, 'tip', newCategory, 0, false, null],
    ]) {
      await client.query(
        'INSERT INTO content_nodes(id,kind,parent_id,sort_order,draft_content,draft_revision,is_public,public_since,deleted_at) VALUES($1,$2,$3,$4,$5,3,$6,$7,$8)',
        [id, kind, parent, rank, data('下書き ' + id), visible, visible ? '2026-10-28T00:00:00Z' : null, deletedAt],
      );
    }
    for (const [id, parent] of [[series, null], [oldCategory, series], [newCategory, series],
      [moved, oldCategory], [deleted, oldCategory], [hidden, newCategory]]) {
      await client.query(
        'INSERT INTO published_snapshots(node_id,source_draft_revision,snapshot,published_at,parent_id) VALUES($1,2,$2,$3,$4)',
        [id, data('公開版 ' + id), '2026-10-28T00:00:00Z', parent],
      );
    }
    // The real migration starts after earlier writes have committed. Flush the
    // fixture's deferred FK checks before DDL while retaining rollback isolation.
    await client.query('SET CONSTRAINTS ALL IMMEDIATE');
    const draftsBefore = (await client.query('SELECT to_jsonb(n) AS value FROM content_nodes n ORDER BY id')).rows;
    const publishedBefore = (await client.query('SELECT to_jsonb(p) AS value FROM published_snapshots p ORDER BY node_id')).rows;
    await client.query(await readFile(new URL('../../../db/migrations/007_published_order.sql', import.meta.url), 'utf8'));
    const draftsAfter = (await client.query('SELECT to_jsonb(n) AS value FROM content_nodes n ORDER BY id')).rows;
    const publishedAfter = (await client.query('SELECT to_jsonb(p) AS value FROM published_snapshots p ORDER BY node_id')).rows;
    assert.deepEqual(draftsAfter, draftsBefore);
    assert.deepEqual(publishedAfter.map(({ value: { sort_order, ...value } }) => ({ value })), publishedBefore);
    const oldRanks = new Map(draftsBefore.map(({ value }) => [value.id, value.sort_order]));
    for (const { value } of publishedAfter) assert.equal(value.sort_order, oldRanks.get(value.node_id));
    assert.equal(publishedAfter.find(({ value }) => value.node_id === moved).value.parent_id, oldCategory);
    assert.equal(publishedAfter.find(({ value }) => value.node_id === hidden).value.sort_order, 2147483647);
    assert.ok(!publishedAfter.some(({ value }) => value.node_id === unpublished));
    // The same transaction also checks the installed constraints, without persisting changes.
    for (const [invalid, sqlState] of [[null, '23502'], [-1, '23514']]) {
      await client.query('SAVEPOINT rank_constraint');
      await assert.rejects(client.query('UPDATE published_snapshots SET sort_order=$1 WHERE node_id=$2', [invalid, moved]),
        error => error.code === sqlState);
      await client.query('ROLLBACK TO SAVEPOINT rank_constraint');
      await client.query('RELEASE SAVEPOINT rank_constraint');
    }
  } finally {
    try { await client.query('ROLLBACK'); } finally { await client.end(); }
  }
});

// A07: read through the actual persistence boundary after each distinct operation.
test('PostgreSQL preserves independent draft-save and published snapshot timestamps', async () => {
  const repository = new PostgresLibraryService();
  const ids = [randomUUID(),randomUUID(),randomUUID(),randomUUID()];
  const now=Date.UTC(2026,11,6), data=title=>({title,body:'本文',details:{}});
  const chapter=async()=> (await repository.read()).nodes.find(n=>n.id===ids[3]);
  try {
    for (const [i,kind] of ['series','volume','part','chapter'].entries()) {
      await repository.mutate(db=>createNode(db,{id:ids[i],kind,parentId:i?ids[i-1]:null,content:data(kind),now}));
      await repository.mutate(db=>publishNode(db,ids[i],1,now+1000));
    }
    assert.equal((await chapter()).draftUpdatedAt,now);
    assert.equal((await chapter()).published.publishedAt,now+1000);
    await repository.mutate(db=>editNode(db,ids[3],2,data('第二稿'),now+2000));
    assert.equal((await chapter()).draftUpdatedAt,now+2000);
    assert.equal((await chapter()).published.publishedAt,now+1000);
    await repository.mutate(db=>setVisibility(db,ids[3],3,false,null,now+3000));
    assert.equal((await chapter()).draftUpdatedAt,now+2000);
    await repository.mutate(db=>publishNode(db,ids[3],4,now+4000));
    assert.equal((await chapter()).draftUpdatedAt,now+2000);
    assert.equal((await chapter()).published.publishedAt,now+4000);
    const reader=toReader(await repository.read(),ids[3],now+5000);
    assert.equal(reader.content.title,'第二稿');
    assert.equal(Object.hasOwn(reader,'draftUpdatedAt'),false);
  } finally { await repository.onModuleDestroy(); }
});

// PB-18 persistence regression: the same repository transaction used by the
// individual and batch visibility endpoint must capture the current saved draft.
test('PostgreSQL re-publication captures the saved version and freezes future reservation', async () => {
  const repository = new PostgresLibraryService();
  const series = randomUUID(), category = randomUUID(), tip = randomUUID(), child = randomUUID();
  const now = Date.UTC(2026,11,6);
  const content = title => ({title,body:'本文',details:{}});
  const get = (db,id) => db.nodes.find(n=>n.id===id);
  try {
    await repository.mutate(db => {
      let next = db;
      for (const [id,kind,parentId] of [[series,'series',null],[category,'category',series],[tip,'tip',category],[child,'tipSection',tip]]) {
        next=createNode(next,{id,kind,parentId,content:content(kind),now});
        next=publishNode(next,id,1,now);
      }
      return next;
    });
    await repository.mutate(db=>setVisibility(db,tip,2,false,null,now+1000));
    await repository.mutate(db=>editNode(db,tip,3,content('再公開対象'),now+2000));
    await repository.mutate(db=>editNode(db,child,2,content('未公開の子下書き'),now+2000));
    const before=await repository.read(), childBefore=structuredClone(get(before,child));
    await assert.rejects(repository.mutate(db=>setVisibility(db,tip,3,true,now+6000,now+3000)),e=>e.code==='conflict');
    assert.deepEqual(get(await repository.read(),tip),get(before,tip));
    await repository.mutate(db=>setVisibility(db,tip,4,true,now+6000,now+3000));
    const reopened=await repository.read(), node=get(reopened,tip);
    assert.equal(node.published.value.title,'再公開対象');
    assert.equal(node.published.sourceRevision,4);
    assert.equal(node.published.publishedAt,now+3000);
    assert.equal(node.draftUpdatedAt,now+2000);
    assert.deepEqual(get(reopened,child),childBefore);
    assert.equal(toReader(reopened,tip,now+5999),null);
    assert.equal(toReader(reopened,child,now+5999),null);
    await repository.mutate(db=>editNode(db,tip,5,content('予約後の下書き'),now+4000));
    const later=await repository.read();
    assert.equal(toReader(later,tip,now+6000)?.content.title,'再公開対象');
    assert.equal(toReader(later,child,now+6000)?.content.title,'tipSection');
    await repository.mutate(db=>setVisibility(db,tip,6,true,now+8000,now+7000));
    const redated=await repository.read();
    assert.deepEqual(get(redated,tip).published,node.published);
    assert.equal(toReader(redated,tip,now+8000)?.content.title,'再公開対象');
  } finally { await repository.onModuleDestroy(); }
});

test('AC-69: outgoing edition, rescheduled snapshot and private draft survive PostgreSQL round trips', async () => {
  const store = new PostgresLibraryService();
  const id = randomUUID(), start = Date.UTC(2026,11,18);
  const content = title => ({title, body:title, details:{}});
  try {
    await store.mutate(db=>createNode(db,{kind:'series',id,content:content('稿A'),now:start}));
    await store.mutate(db=>publishNode(db,id,1,start));
    await store.mutate(db=>editNode(db,id,2,content('稿B'),start+1));
    await store.mutate(db=>publishNode(db,id,3,start+2,start+10));
    await store.mutate(db=>editNode(db,id,4,content('稿C'),start+3));
    await store.mutate(db=>setVisibility(db,id,5,true,start+20,start+4));
    for (const offset of [4,10,19,20,21]) {
      for (const mode of ['item','path','series','tree']) {
        const rows = await store.readPublic({mode,id},start+offset);
        const out = toReader(rows,id,start+offset);
        assert.equal(out?.content.title,offset<20?'稿A':'稿B',mode);
        assert.equal(out.publicSince,start+(offset<20?0:20));
        assert.ok(!JSON.stringify(rows).includes('稿C'));
      }
    }
    assert.equal((await store.read()).nodes.find(n=>n.id===id).draft.title,'稿C');
  } finally { await store.onModuleDestroy(); }
});
