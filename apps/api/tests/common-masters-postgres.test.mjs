import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
require('reflect-metadata');
const { Pool } = require('pg');
const { CommonMastersService, deleteAdmission } = require('../dist/common-masters.service.js');

test('CAT deletion admission distinguishes conflict, references, and valid deletion', () => {
  assert.equal(deleteAdmission(false,false),'conflict');
  assert.equal(deleteAdmission(false,true),'conflict');
  assert.equal(deleteAdmission(true,true),'referenced');
  assert.equal(deleteAdmission(true,false),'allowed');
});

test('Series Tag and site-wide Div masters support stable IDs, ordering, guarded CRUD, and reference protections', async () => {
  assert.ok(process.env.DATABASE_URL,'DATABASE_URL required');
  const svc = new CommonMastersService();
  const db = new Pool({connectionString:process.env.DATABASE_URL});
  const suffix = randomUUID();
  const seriesId=randomUUID();
  let tag, div;
  try {
    await db.query("INSERT INTO content_nodes(id,kind,parent_id,draft_content,draft_revision) VALUES ($1,'series',NULL,$2,1)",[seriesId,JSON.stringify({title:suffix,body:'',details:{}})]);
    tag = await svc.create('tags',{group:'characters-'+suffix,name:'人物',order:3},seriesId);
    div = await svc.create('classifications',{kind:'role-'+suffix,name:'役割',value:'writer',order:1});
    assert.match(tag.id,/^[0-9a-f-]{36}$/i);
    assert.notEqual(tag.id,div.id);
    assert.equal(tag.revision,1);
    assert.equal(div.value,'writer');
    await assert.rejects(svc.create('classifications',{kind:div.kind,name:div.name,value:'other',order:2}),
      e=>e.status===409&&e.getResponse().code==='duplicate-master-name');
    assert.ok((await svc.list('tags',seriesId)).some(row=>row.id===tag.id));
    assert.ok((await svc.list('classifications')).some(row=>row.id===div.id));
    await assert.rejects(svc.create('tags',{group:tag.group,name:tag.name,order:3},seriesId),e=>e.status===409);
    await assert.rejects(svc.edit('tags',tag.id,{group:tag.group,name:'改名',order:3,expectedRevision:7},seriesId),e=>e.status===409);
    div=await svc.edit('classifications',div.id,{kind:div.kind,name:'役割',value:'author',order:0,expectedRevision:div.revision});
    assert.equal(div.revision,2);
    assert.equal(div.value,'author');
    const memoId=randomUUID();
    await db.query('INSERT INTO author_memos(id,title,tags,series_id) VALUES($1,$2,$3::jsonb,$4)',[
      memoId,'master-catalog-test-'+suffix,JSON.stringify([tag.id]),seriesId,
    ]);
    await assert.rejects(svc.remove('tags',tag.id,tag.revision,seriesId),e=>e.status===409,'in-use tag deletion refused');
    await assert.rejects(svc.edit('tags',tag.id,{group:tag.group,name:'改名',order:3,expectedRevision:tag.revision},seriesId),e=>e.status===409,'in-use tag rename refused');
    // PostgreSQL accepts upper-case UUID spelling as the same row identity.
    // JSONB reference membership must use that row's canonical ID.
    await assert.rejects(svc.edit('tags',tag.id.toUpperCase(),{
      group:tag.group,name:'別名',order:3,expectedRevision:tag.revision,
    },seriesId),e=>e.status===409,'upper-case UUID must not bypass referenced rename protection');
    await assert.rejects(svc.remove('tags',tag.id.toUpperCase(),tag.revision,seriesId),
      e=>e.status===409,'upper-case UUID must not bypass referenced delete protection');
    assert.equal((await svc.list('tags',seriesId)).find(row=>row.id===tag.id).name,tag.name);
    await db.query('DELETE FROM author_memos WHERE id=$1',[memoId]);
    tag=await svc.edit('tags',tag.id,{group:tag.group,name:'改名',order:0,expectedRevision:tag.revision},seriesId);
    assert.equal(tag.revision,2);
    assert.equal(tag.order,0);
    await assert.rejects(svc.remove('tags',tag.id,1,seriesId),e=>e.status===409,'stale delete refused');
    assert.deepEqual(await svc.remove('tags',tag.id,tag.revision,seriesId),{ok:true});
    tag=null;
    assert.deepEqual(await svc.remove('classifications',div.id,div.revision),{ok:true});
    div=null;
  } finally {
    await db.query('DELETE FROM author_memos WHERE title=$1',['master-catalog-test-'+suffix]);
    if (tag) await db.query('DELETE FROM common_master_tags WHERE id=$1',[tag.id]);
    if (div) await db.query('DELETE FROM common_master_divisions WHERE id=$1',[div.id]);
    await db.query('DELETE FROM content_nodes WHERE id=$1',[seriesId]);
    await db.end();
    await svc.onModuleDestroy();
  }
});

test('W09 D01/D06: names are unique per series, regardless of optional group', async()=>{
  const db=new Pool({connectionString:process.env.DATABASE_URL});
  const master=new CommonMastersService();
  const series=[randomUUID(),randomUUID()];
  const [a,b]=series;
  const entry={name:'人物',order:0};
  try {
    for(const id of series) await db.query("INSERT INTO content_nodes(id,kind,draft_content,draft_revision) VALUES ($1,'series',$2,1)",[id,{title:id,body:'',details:{}}]);
    const empty=await master.create('tags',entry,a);
    assert.equal(empty.group,null);
    const query="SELECT group_name FROM common_master_tags WHERE id=$1";
    assert.equal((await db.query(query,[empty.id])).rows[0].group_name,null);
    for(const group of [null,'','　 ',' \t ']) {
      await assert.rejects(master.create('tags',{...entry,group},a),e=>e.status===409);
    }
    await assert.rejects(master.create('tags',{...entry,group:1},a),e=>e.status===400);
    await assert.rejects(master.create('classifications',{...entry,value:'1'}),e=>e.status===400);
    await assert.rejects(master.create('tags',{name:' ',order:0},a),e=>e.status===400);
    const other=await master.create('tags',{...entry,group:''},b);
    assert.equal(other.group,null);
    const duplicate=e=>e.status===409&&e.getResponse().code==='duplicate-tag-name';
    await assert.rejects(master.create('tags',{...entry,group:'地域'},a),duplicate);
    const different={...entry,name:'場所'};
    const grouped=await master.create('tags',{...different,group:' 地域 '},a);
    assert.equal(grouped.group,'地域');
    for(const group of [' ', '地域','別分類']) {
      await assert.rejects(master.edit('tags',grouped.id,{...entry,group,expectedRevision:1},a),duplicate);
    }
    assert.deepEqual((await master.list('tags',a)).find(x=>x.id===grouped.id),grouped);
    const moved=await master.edit('tags',empty.id,{...entry,group:'登場',expectedRevision:1},a);
    assert.equal(moved.group,'登場');
    const retained=await master.edit('tags',moved.id,{...entry,order:2,expectedRevision:2},a);
    assert.equal(retained.group,'登場');
    await assert.rejects(master.create('tags',{name:'　人物 ',order:0,group:'別'},a),duplicate);
    const cleared=await master.edit('tags',grouped.id,{...different,group:null,expectedRevision:1},a);
    assert.equal(cleared.group,null);
    const race=await Promise.allSettled(['A','B'].map(group=>master.create('tags',{group,name:'同時',order:1},a)));
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
    assert.ok(duplicate(race.find(x=>x.status==='rejected').reason));
    await assert.rejects(db.query("INSERT INTO common_master_tags(id,series_id,group_name,name,sort_order) VALUES($1,$2,'X',$3,0)",[randomUUID(),a,entry.name]),e=>e.code==='23505');
    await assert.rejects(db.query("INSERT INTO common_master_tags(id,series_id,name,sort_order) VALUES($1,$2,$3,0)",[randomUUID(),a,entry.name]),e=>e.code==='23505');
  } finally {
    await db.query('DELETE FROM common_master_tags WHERE series_id=ANY($1::uuid[])',[series]);
    await db.query('DELETE FROM content_nodes WHERE id=ANY($1::uuid[])',[series]);
    await master.onModuleDestroy();await db.end();
  }
});
