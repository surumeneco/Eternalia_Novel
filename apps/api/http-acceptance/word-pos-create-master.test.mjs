import pg from 'pg';
/** LG-05: reject unknown POS in direct author POST via API and Nuxt proxy (real disposable PG). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
assert.notEqual(process.env.NODE_ENV,'production');
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const web=process.env.HTTP_BASE_URL,api=process.env.HTTP_API_URL;
for(const url of [web,api])assert.match(url??'',/^http:\/\/127\.0\.0\.1:\d+$/);
const headers={Cookie:'eternalia_author='+fixture.authorToken,Origin:web,'Content-Type':'application/json'};
const request=async(root,method,path,body)=>{
  const response=await fetch(root+path,{method,redirect:'manual',headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  const raw=await response.text();let parsed;try{parsed=JSON.parse(raw)}catch{parsed=raw}
  return {status:response.status,body:parsed,text:raw};
};
async function create(root,kind,parentId,title,details={}){
  const result=await request(root,'POST','/api/admin/nodes',{kind,parentId,content:{title,body:'',details}});
  assert.equal(result.status,201,result.text);
  return result.body.id;
}
const meaning=(partOfSpeechId)=>({meanings:JSON.stringify([{
  id:randomUUID(),partOfSpeechId,definition:'意味',etymologies:[],
}])});
const list=async()=>{
  const result=await request(api,'GET','/api/admin/nodes');assert.equal(result.status,200,result.text);return result.body;
};

test('LG-05: Nest and Nuxt reject unknown word POS with 400, preserve data and accept registered POS', {timeout:120000}, async()=>{
  const stamp=fixture.prefix+'-pos-domain-http-'+randomUUID().slice(0,8);
  const world=await create(api,'series',null,stamp+'-series');
  const nounId=randomUUID();
  const classes={wordClasses:JSON.stringify([{id:nounId,name:'名詞',description:''}])};
  const language=await create(api,'language',world,stamp+'-language',classes);
  const empty=await create(api,'language',world,stamp+'-empty-language');
  const before=(await list()).length;
  for(const root of [api,web]){
    for(const [parentId,pos] of [[language,randomUUID()],[language,undefined],[language,null],[language,''],[empty,nounId],[empty,'']]){
      const rejected=await request(root,'POST','/api/admin/nodes',{
        kind:'word',parentId,content:{title:stamp+'-rejected-'+randomUUID(),body:'',details:meaning(pos)},
      });
      assert.equal(rejected.status,400,root+' should reject '+pos+': '+rejected.text);
      assert.equal(rejected.body.statusCode,400);
      assert.match(rejected.body.message,/品詞/);
    }
  }
  assert.equal((await list()).length,before,'rejected direct POST must not commit extra nodes');
  const accepted=await create(web,'word',language,stamp+'-accepted',meaning(nounId));
  assert.ok((await list()).some(x=>x.id===accepted));
  const saved=(await list()).find(x=>x.id===accepted);
  for(const root of [api,web]){
    for(const pos of [undefined,null,'',randomUUID()]){
      const rejected=await request(root,'PATCH','/api/admin/nodes/'+accepted,{
        expectedRevision:saved.revision,content:{title:stamp+'-invalid-edit',body:'',details:meaning(pos)},
      });
      assert.equal(rejected.status,400,rejected.text);
      assert.match(rejected.body.message,/品詞/);
      assert.deepEqual((await list()).find(x=>x.id===accepted),saved,'failed update must preserve draft and revision');
    }
  }
  const hidden=await fetch(web+'/api/public/items/'+accepted);
  assert.equal(hidden.status,404,'new draft-only word has no public snapshot');
  // Observe persisted rows directly, independently of the HTTP projection.
  const dbUrl=new URL(process.env.DATABASE_URL);
  assert.ok(['127.0.0.1','localhost'].includes(dbUrl.hostname)&&dbUrl.pathname==='/eternalia_http','only disposable test database');
  const client=new pg.Client({connectionString:dbUrl.toString()});
  await client.connect();
  try {
    const {rows}=await client.query(`SELECT n.id::text,n.parent_id::text,n.draft_content,p.node_id::text AS snapshot_id
      FROM content_nodes n LEFT JOIN published_snapshots p ON p.node_id=n.id
      WHERE n.parent_id=ANY($1::uuid[]) AND n.kind='word' ORDER BY n.id`,[[language,empty]]);
    assert.deepEqual(rows.map(x=>x.id).sort(),[accepted]);
    for(const row of rows){
      assert.equal(row.parent_id,language);
      assert.equal(JSON.parse(row.draft_content.details.meanings)[0].partOfSpeechId,nounId);
      assert.equal(row.snapshot_id,null);
    }
  }finally{await client.end()}
});

// A legacy row is deliberately constructed in this isolated database, not via an
// invalid modern author request. Its valid previous snapshot must survive refusal.
test('LG-05/11: legacy invalid draft cannot be republished through Nest or Nuxt', {timeout:120000}, async()=>{
  const stamp=fixture.prefix+'-pos-legacy-'+randomUUID().slice(0,8);
  const world=await create(api,'series',null,stamp+'-series');
  const nounId=randomUUID();
  const language=await create(api,'language',world,stamp+'-language',{wordClasses:JSON.stringify([{id:nounId,name:'名詞',description:''}])});
  const word=await create(api,'word',language,stamp+'-word',meaning(nounId));
  for(const id of [world,language,word]){
    const result=await request(api,'POST','/api/admin/nodes/'+id+'/publish',{expectedRevision:1});
    assert.equal(result.status,200,result.text);
  }
  const beforePublic=await fetch(web+'/api/public/items/'+word);
  assert.equal(beforePublic.status,200);
  const published=await beforePublic.json();
  const dbUrl=new URL(process.env.DATABASE_URL);
  assert.ok(['127.0.0.1','localhost'].includes(dbUrl.hostname)&&dbUrl.pathname==='/eternalia_http','only disposable test database');
  const client=new pg.Client({connectionString:dbUrl.toString()});
  await client.connect();
  try {
    const result=await client.query(`UPDATE content_nodes SET draft_content=jsonb_set(draft_content,'{details,meanings}',to_jsonb($2::text)) WHERE id=$1 AND kind='word'`,[word,meaning('').meanings]);
    assert.equal(result.rowCount,1);
    const read=async()=>{const {rows}=await client.query(`SELECT n.*, p.snapshot,p.source_draft_revision,p.published_at FROM content_nodes n LEFT JOIN published_snapshots p ON p.node_id=n.id WHERE n.id=$1`,[word]);assert.equal(rows.length,1);return rows[0];};
    const original=await read();
    for(const root of [api,web]){
      const rejected=await request(root,'POST','/api/admin/nodes/'+word+'/publish',{expectedRevision:original.draft_revision});
      assert.equal(rejected.status,400,rejected.text);
      assert.match(rejected.body.message,/品詞/);
      assert.deepEqual(await read(),original,'failed publication must not change either persisted version');
      const response=await fetch(web+'/api/public/items/'+word);
      assert.equal(response.status,200);assert.deepEqual(await response.json(),published);
    }
    const repaired=await request(web,'PATCH','/api/admin/nodes/'+word,{expectedRevision:original.draft_revision,content:{title:stamp+'-repaired',body:'',details:meaning(nounId)}});
    assert.equal(repaired.status,200,repaired.text);
    const after=(await list()).find(x=>x.id===word);
    assert.equal(after.revision,original.draft_revision+1);
    assert.equal((await (await fetch(web+'/api/public/items/'+word)).json()).content.title,published.content.title);
    const released=await request(web,'POST','/api/admin/nodes/'+word+'/publish',{expectedRevision:after.revision});
    assert.equal(released.status,200,released.text);
    assert.equal((await (await fetch(web+'/api/public/items/'+word)).json()).content.title,stamp+'-repaired');
  }finally{await client.end()}
});
