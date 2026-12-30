import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
const require=createRequire(new URL('../../../../../../apps/api/package.json',import.meta.url));
require('reflect-metadata');
const {Pool}=require('pg');
const {AuthorMemosService}=require('./dist/author-memos.service.js');
const {CommonMastersService}=require('./dist/common-masters.service.js');
const {PostgresLibraryService}=require('./dist/postgres-library.service.js');
const {createNode,softDeleteNode}=require('@eternalia/contracts');
export async function observeCatalog(condition) {
  if(!process.env.DATABASE_URL || !['127.0.0.1','localhost'].includes(new URL(process.env.DATABASE_URL).hostname)) throw Error('Disposable loopback PostgreSQL required');
  const db=new Pool({connectionString:process.env.DATABASE_URL});
  const memos=new AuthorMemosService(), tags=new CommonMastersService(), library=new PostgresLibraryService();
  const [a,b,dead,category,tip]=Array.from({length:5},()=>randomUUID());
  const prefix='cat-scope-'+randomUUID();
  const group='memo';
  const content=(title)=>({title,body:'',details:{}});
  const tag=(name)=>({group,name,order:0});
  const memo=(suffix,ids=[])=>({title:prefix+'-'+suffix,body:'private text',tags:ids});
  const status=async(fn)=>{try{await fn();return 200;}catch(e){if(typeof e?.getStatus==='function')return e.getStatus();throw e;}};
  const rows=async()=> (await db.query('SELECT to_jsonb(m) AS v FROM author_memos m WHERE title LIKE $1 ORDER BY id',[prefix+'-%'])).rows.map(x=>x.v);
  const tagRows=async()=> (await db.query('SELECT to_jsonb(t) AS v FROM common_master_tags t WHERE series_id=ANY($1::uuid[]) ORDER BY id',[[a,b,dead]])).rows.map(x=>x.v);
  const scoped=(list,id)=>list.filter(x=>x.id===id).length===1;
  let response=false,persisted=false;
  try {
    await db.query(`INSERT INTO content_nodes(id,kind,parent_id,draft_content,draft_revision,deleted_at) VALUES ($1,'series',NULL,$5,1,NULL),($2,'series',NULL,$5,1,NULL),($3,'series',NULL,$5,1,NOW()),($4,'category',$1,$5,1,NULL)`,[a,b,dead,category,JSON.stringify(content(prefix))]);
    if(condition==='一覧所属分離') {
      const ta=await tags.create('tags',tag('a'),a),tb=await tags.create('tags',tag('b'),b);
      const ma=await memos.create(memo('a',[ta.id]),a),mb=await memos.create(memo('b',[tb.id]),b);
      const at=await tags.list('tags',a),bt=await tags.list('tags',b),am=await memos.list(a),bm=await memos.list(b);
      response=scoped(at,ta.id)&&!scoped(at,tb.id)&&scoped(bt,tb.id)&&!scoped(bt,ta.id)&&scoped(am,ma.id)&&!scoped(am,mb.id)&&scoped(bm,mb.id)&&!scoped(bm,ma.id)&&ta.seriesId===a&&ma.seriesId===a;
      persisted=(await rows()).every(x=>x.series_id===(x.id===ma.id?a:b))&&(await tagRows()).every(x=>x.series_id===(x.id===ta.id?a:b));
    } else if(condition==='タグ一意性') {
      const ta=await tags.create('tags',tag('same'),a);
      const other=await status(()=>tags.create('tags',tag('same'),b));
      response=other===200&&await status(()=>tags.create('tags',tag('same'),a))===409;
      const records=await tagRows();persisted=records.length===2&&records.some(x=>x.id===ta.id&&x.series_id===a)&&records.some(x=>x.series_id===b);
    } else if(condition==='越境書込み拒否') {
      const ta=await tags.create('tags',tag('a'),a),tb=await tags.create('tags',tag('b'),b);
      const ma=await memos.create(memo('a',[ta.id]),a);
      const before=await rows(),beforeTags=await tagRows();
      response=await status(()=>memos.create(memo('bad',[tb.id]),a))===400&&await status(()=>memos.edit(ma.id,1,memo('a',[tb.id]),a))===400&&await status(()=>memos.edit(ma.id,1,memo('wrong'),b))===404&&await status(()=>tags.edit('tags',ta.id,{...tag('renamed'),expectedRevision:1},b))===404&&await status(()=>tags.remove('tags',ta.id,1,b))===404&&await status(()=>library.mutate(l=>createNode(l,{id:tip,kind:'tip',parentId:category,content:{...content(prefix),details:{tagIds:JSON.stringify([tb.id])}},now:Date.now()})))===400;
      persisted=isDeepStrictEqual(before,await rows())&&isDeepStrictEqual(beforeTags,await tagRows())&&!(await db.query('SELECT 1 FROM content_nodes WHERE id=$1',[tip])).rowCount;
    } else if(condition==='メモ論理削除') {
      const ta=await tags.create('tags',tag('a'),a),ma=await memos.create(memo('a',[ta.id]),a);
      if(typeof memos.remove==='function') {
        response=await status(()=>tags.remove('tags',ta.id,1,a))===409&&await status(()=>memos.remove(ma.id,2,a))===409&&await status(()=>memos.remove(ma.id,1,b))===404&&await status(()=>memos.remove(ma.id,1,a))===200&&!(await memos.list(a)).some(x=>x.id===ma.id)&&await status(()=>memos.edit(ma.id,2,memo('a'),a))===404&&await status(()=>tags.remove('tags',ta.id,1,a))===200;
      }
      const [record]=await rows();persisted=record?.deleted_at!=null&&record?.revision===2&&record?.body===ma.body&&isDeepStrictEqual(record?.tags,ma.tags);
    } else if(condition==='シリーズ削除保護') {
      const mb=await memos.create(memo('b'),b);
      const removeSeries=()=>library.mutate(l=>softDeleteNode(l,b,1,Date.now()));
      response=await status(removeSeries)===400;
      if(response&&typeof memos.remove==='function')response=await status(()=>memos.remove(mb.id,1,b))===200&&await status(removeSeries)===200;
      const result=await db.query('SELECT deleted_at FROM content_nodes WHERE id=$1',[b]);persisted=result.rows[0]?.deleted_at!=null&&(await rows()).some(x=>x.id===mb.id&&x.deleted_at!=null);
    } else if(condition==='所属不正') {
      const nonexistent=randomUUID();
      response=await status(()=>memos.create(memo('bad'),nonexistent))===404&&await status(()=>tags.create('tags',tag('bad'),dead))===404&&await status(()=>memos.list(category))===404&&await status(()=>tags.list('tags','invalid'))===400;
      persisted=(await rows()).length===0&&(await tagRows()).length===0;
    } else throw Error('Unknown case: '+condition);
    return {'出力.応答一致':response,'出力.永続状態一致':persisted};
  } finally {
    await db.query('DELETE FROM author_memos WHERE title LIKE $1',[prefix+'-%']);
    await db.query('DELETE FROM common_master_tags WHERE series_id=ANY($1::uuid[])',[[a,b,dead]]);
    await db.query('DELETE FROM content_nodes WHERE id=ANY($1::uuid[])',[[tip,category,a,b,dead]]);
    await Promise.all([db.end(),memos.onModuleDestroy(),tags.onModuleDestroy(),library.onModuleDestroy()]);
  }
}
