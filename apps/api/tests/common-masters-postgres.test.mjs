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
    tag = await svc.create('tags',{group:'memo',name:'人物',order:3},seriesId);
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
    const blocked = code => error => {
      assert.equal(error.status, 409);
      const body = error.getResponse();
      assert.equal(body.code, code);
      assert.deepEqual(body.references, [{
        kind:'memo', title:'master-catalog-test-'+suffix, category:null, draft:false, published:false,
      }]);
      return true;
    };
    await assert.rejects(svc.remove('tags',tag.id,tag.revision,seriesId),blocked('tag-delete-blocked'));
    await assert.rejects(svc.edit('tags',tag.id,{group:tag.group,name:'改名',order:3,expectedRevision:tag.revision},seriesId),blocked('tag-rename-blocked'));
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

test('CM-12: purpose is required, unique after trimming and independent across series', async()=>{
  const db=new Pool({connectionString:process.env.DATABASE_URL});
  const master=new CommonMastersService();
  const series=[randomUUID(),randomUUID()];
  const [a,b]=series;
  const entry={name:'人物',order:0,group:'tip'};
  const duplicate=e=>e.status===409&&e.getResponse().code==='duplicate-tag-name';
  try {
    for(const id of series) await db.query("INSERT INTO content_nodes(id,kind,draft_content,draft_revision) VALUES ($1,'series',$2,1)",[id,{title:id,body:'',details:{}}]);
    for (const group of [null,undefined,'','　 ',1,'anything']) {
      await assert.rejects(master.create('tags',{...entry,group},a),e=>e.status===400);
    }
    await assert.rejects(master.create('classifications',{name:entry.name,value:'1',order:0}),e=>e.status===400);
    await assert.rejects(master.create('tags',{...entry,name:' '},a),e=>e.status===400);
    const one=await master.create('tags',entry,a);
    const two=await master.create('tags',{...entry,group:'memo'},a);
    const foreign=await master.create('tags',entry,b);
    assert.equal(new Set([one.id,two.id,foreign.id]).size,3);
    await assert.rejects(master.create('tags',{...entry,name:'　人物 '},a),duplicate);
    const edit=(id,fields)=>master.edit('tags',id,{...entry,expectedRevision:1,...fields},a);
    await assert.rejects(edit(two.id,{}),duplicate);
    const other=await master.create('tags',{...entry,name:'場所'},a);
    await assert.rejects(edit(other.id,{name:' 人物 '}),duplicate);
    assert.equal((await edit(one.id,{name:' 人物 '})).id,one.id);
    const race=await Promise.allSettled([0,1].map(order=>master.create('tags',{...entry,name:'同時',order},a)));
    assert.equal(race.filter(x=>x.status==='fulfilled').length,1);
    assert.ok(duplicate(race.find(x=>x.status==='rejected').reason));
    await assert.rejects(db.query("INSERT INTO common_master_tags(id,series_id,group_name,name) VALUES($1,$2,'tip',$3)",[randomUUID(),a,' 人物　']),e=>e.code==='23P01');
    await assert.rejects(db.query("INSERT INTO common_master_tags(id,series_id,name) VALUES($1,$2,'未設定')",[randomUUID(),a]),e=>e.code==='23514');
  } finally {
    await db.query('DELETE FROM common_master_tags WHERE series_id=ANY($1::uuid[])',[series]);
    await db.query('DELETE FROM content_nodes WHERE id=ANY($1::uuid[])',[series]);
    await master.onModuleDestroy();await db.end();
  }
});
