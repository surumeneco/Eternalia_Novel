import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import pg from 'pg';

// The current CAT vector exercises the actual author HTTP and PostgreSQL boundary.
export function createDriver() {
  return {
    async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>) {},
    async observeState():Promise<Record<string,unknown>> { return {}; },
    async trigger(_operation:string,input:Record<string,unknown>) {
      if (["別系列所属","基準年改変","基準識別改変","基準改名並替","基準参照中削除","最後の区分削除再作成","基準公開版なし","基準より早い公開","基準と同時公開","基準非公開化","基準公開後ろ倒し","非基準非公開化","下書き公開分離"].includes(String(input['入力.条件']))) return observeLifecycle(String(input['入力.条件']));
      if (["出来事年欠損","導出年範囲境界","公開区分なし","公開基準不整合","非公開対象取得","作者資料参照","初回同時作成"].includes(String(input['入力.条件']))) return observeRemaining(String(input['入力.条件']));
      if (input['入力.条件'] !== '初回作成') return observeCreation(String(input['入力.条件']));
      if (process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB !== '1' || process.env.NODE_ENV === 'production') throw new Error('Disposable test database required');
      const base = process.env.HTTP_API_URL;
      if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Loopback test API required');
      const db = new URL(process.env.DATABASE_URL!);
      if (db.hostname !== '127.0.0.1' || db.pathname !== '/eternalia_t1') throw new Error('Dedicated test database required');
      const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE!, 'utf8'));
      const prefix = 'cat-initial-' + randomUUID();
      async function request(path:string, method='GET', body?:unknown, author=false) {
        const res=await fetch(base+path,{method,headers:author?{Cookie:'eternalia_author='+fixture.authorToken,Origin:base,'Content-Type':'application/json'}:{},...(body===undefined?{}:{body:JSON.stringify(body)})});
        const raw=await res.text(); return {status:res.status,raw,value:JSON.parse(raw)};
      }
      const series=await request('/api/admin/nodes','POST',{kind:'series',parentId:null,content:{title:prefix,body:'',details:{}}},true);
      if(series.status!==201) throw new Error('Fixture series create failed: '+series.status);
      const sid=series.value.id;
      const publish=await request('/api/admin/nodes/'+sid+'/publish','POST',{expectedRevision:1},true);
      if(publish.status!==200) throw new Error('Fixture series publish failed: '+publish.status);
      const created=await request('/api/admin/nodes','POST',{kind:'periodization',parentId:sid,content:{title:prefix+'-private-period',body:'',details:{}}},true);
      const id=created.value?.id;
      const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
      let rows;
      try { rows=(await pool.query(`SELECT n.id,n.parent_id,n.draft_content,n.draft_revision,n.is_public,n.public_since,s.node_id AS snapshot_id FROM content_nodes n LEFT JOIN published_snapshots s ON s.node_id=n.id WHERE n.parent_id=$1 AND n.kind='periodization' AND n.deleted_at IS NULL`,[sid])).rows; }
      finally { await pool.end(); }
      const row=rows[0]; const details=row?.draft_content?.details;
      const screen=await request('/api/public/series/'+sid+'/screen/timeline/'+sid);
      const item=id?await request('/api/public/items/'+id):null;
      const output={
        '出力.結果':created.status===201?'成功':created.status>=400&&created.status<500?'拒否':'失敗',
        '出力.状態一致':rows.length===1&&row.id===id&&row.parent_id===sid&&row.draft_revision===1&&row.snapshot_id===null&&row.is_public===false&&row.public_since===null&&details?.timelineBase==='true'&&details?.relativeYears==='0',
        '出力.公開一致':screen.status===200&&Array.isArray(screen.value)&&screen.value.every((n:{id:string})=>n.id!==id)&&item?.status===404,
        '出力.換算一致':details?.relativeYears==='0'&&details?.timelineBase==='true',
        '出力.非漏出':!screen.raw.includes(prefix+'-private-period')&&!!id&&!screen.raw.includes(id)&&item?.status===404&&!item.raw.includes(prefix+'-private-period')
      };
      console.info('CAT initial observation',JSON.stringify({createStatus:created.status,periodCount:rows.length,base:details?.timelineBase??null,offset:details?.relativeYears??null,publicStatus:screen.status,itemStatus:item?.status,output}));
      return output;
    }
  };
}

/** Independent real HTTP/DB observations for the next persistence cases.
 * A fresh series per vector prevents other tests from choosing the base. */
async function observeCreation(condition: string) {
  const cases = ['同年区分追加','負正相対年','初回非零','相対年欠損','相対年小数','相対年範囲超過'];
  if (!cases.includes(condition)) throw new Error('Unbound observation: '+condition);
  if (process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB !== '1' || process.env.NODE_ENV === 'production') throw new Error('Disposable test database required');
  const base=process.env.HTTP_API_URL;
  if(!base||!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error('Loopback test API required');
  const db=new URL(process.env.DATABASE_URL!);
  if(db.hostname!=='127.0.0.1'||db.pathname!=='/eternalia_t1') throw new Error('Dedicated test database required');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE!,'utf8'));
  const prefix='cat-period-'+randomUUID();
  async function request(path:string,method='GET',body?:unknown,author=false) {
    const res=await fetch(base+path,{method,headers:author?{Cookie:'eternalia_author='+fixture.authorToken,Origin:base,'Content-Type':'application/json'}:{},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const raw=await res.text();return {status:res.status,raw,value:JSON.parse(raw)};
  }
  const series=await request('/api/admin/nodes','POST',{kind:'series',parentId:null,content:{title:prefix,body:'',details:{}}},true);
  if(series.status!==201) throw new Error('Fixture series create failed: '+series.status);
  const sid=series.value.id;
  const publish=await request('/api/admin/nodes/'+sid+'/publish','POST',{expectedRevision:1},true);
  if(publish.status!==200) throw new Error('Fixture series publish failed: '+publish.status);
  const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
  const snapshot=async()=> (await pool.query("SELECT n.id,n.parent_id,n.draft_content,n.draft_revision,n.is_public,n.public_since,n.sort_order,n.updated_at,n.deleted_at,s.node_id AS snapshot_id,s.snapshot FROM content_nodes n LEFT JOIN published_snapshots s ON s.node_id=n.id WHERE n.parent_id=$1 AND n.kind='periodization' ORDER BY n.id",[sid])).rows;
  const create=async(suffix:string,offset?:string)=>request('/api/admin/nodes','POST',{kind:'periodization',parentId:sid,content:{title:prefix+'-'+suffix,body:'',details:offset===undefined?{}:{relativeYears:offset}}},true);
  try {
    let rootId:string|undefined;
    if(condition!=='初回非零') {
      const root=await create('root','0');
      if(root.status!==201)throw new Error('Fixture base create failed: '+root.status);
      rootId=root.value.id;
    }
    const before=await snapshot();
    const expectedOffsets=condition==='同年区分追加'?['0']:condition==='負正相対年'?['-42','12']:[];
    const requests=condition==='同年区分追加'?['0']:condition==='負正相対年'?['-42','+0012']:condition==='初回非零'?['1']:condition==='相対年欠損'?[undefined,'']:condition==='相対年小数'?['1.5']:['9007199254740992','-9007199254740992'];
    const results=[];
    for(let i=0;i<requests.length;i++)results.push(await create('target-'+i,requests[i]));
    const after=await snapshot(),ids=results.filter(r=>r.status===201).map(r=>r.value.id);
    const success=expectedOffsets.length>0;
    const root=after.find(r=>r.id===rootId);
    const rootOK=rootId===undefined?before.length===0:before.length===1&&root?.draft_content.details.timelineBase==='true'&&root.draft_content.details.relativeYears==='0'&&JSON.stringify(root)===JSON.stringify(before[0]);
    const fresh=ids.map(id=>after.find(r=>r.id===id));
    const state=success?rootOK&&after.length===1+expectedOffsets.length&&fresh.length===expectedOffsets.length&&after.filter(r=>r.draft_content.details.timelineBase==='true').length===1&&fresh.every(r=>r&&r.parent_id===sid&&r.draft_revision===1&&r.is_public===false&&r.public_since===null&&r.snapshot_id===null&&r.deleted_at===null):rootOK&&JSON.stringify(after)===JSON.stringify(before);
    const conversion=success?fresh.length===expectedOffsets.length&&fresh.every((r,i)=>r?.draft_content.details.relativeYears===expectedOffsets[i]&&r?.draft_content.details.timelineBase!=='true'):JSON.stringify(after)===JSON.stringify(before);
    const screen=await request('/api/public/series/'+sid+'/screen/timeline/'+sid);
    const privateIds=after.map(r=>r.id);
    const detail=await Promise.all(privateIds.map(id=>request('/api/public/items/'+id)));
    const publicOK=screen.status===200&&Array.isArray(screen.value)&&screen.value.every((n:{id:string})=>!privateIds.includes(n.id))&&detail.every(r=>r.status===404);
    const privacy=privateIds.every(id=>!screen.raw.includes(id))&&!screen.raw.includes(prefix+'-root')&&!screen.raw.includes(prefix+'-target-')&&detail.every(r=>!r.raw.includes(prefix+'-root')&&!r.raw.includes(prefix+'-target-'));
    const output={'出力.結果':results.every(r=>r.status===201)?'成功':results.every(r=>r.status===400)?'拒否':'失敗','出力.状態一致':state,'出力.公開一致':publicOK,'出力.換算一致':conversion,'出力.非漏出':privacy};
    console.info('CAT creation observation '+JSON.stringify({condition,statuses:results.map(r=>r.status),beforeCount:before.length,afterCount:after.length,offsets:fresh.map(r=>r?.draft_content.details.relativeYears??null),output}));
    return output;
  }finally{await pool.end();}
}

/** Mutation and publication lifecycle observations. Each case operates on an
 * independently created series. Snapshot comparison includes the complete
 * persisted node and published snapshot, including revision and timestamps. */
async function observeLifecycle(condition:string) {
  if(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB!=='1'||process.env.NODE_ENV==='production')throw new Error('Disposable database required');
  const api=process.env.HTTP_API_URL;
  if(!api||!/^http:\/\/127\.0\.0\.1:\d+$/.test(api))throw new Error('Loopback API required');
  const db=new URL(process.env.DATABASE_URL!);
  if(db.hostname!=='127.0.0.1'||db.pathname!=='/eternalia_t1')throw new Error('Dedicated database required');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE!,'utf8'));
  const prefix='cat-lifecycle-'+randomUUID();
  const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
  async function request(path:string,method='GET',body?:unknown,author=false) {
    const res=await fetch(api+path,{method,headers:author?{Cookie:'eternalia_author='+fixture.authorToken,Origin:api,'Content-Type':'application/json'}:{},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const raw=await res.text(); return {status:res.status,raw,value:JSON.parse(raw)};
  }
  const content=(name:string,details:Record<string,string>={})=>({title:prefix+'-'+name,body:'',details});
  const create=(kind:string,parentId:string|null,name:string,details:Record<string,string>={})=>request('/api/admin/nodes','POST',{kind,parentId,content:content(name,details)},true);
  const must=async (promise:ReturnType<typeof request>,status:number)=>{const r=await promise;if(r.status!==status)throw new Error('Fixture '+r.status+': '+r.raw);return r.value;};
  const write=(id:string,action:string,revision:number,fields:Record<string,unknown>={})=>request('/api/admin/nodes/'+id+(action?'/'+action:''),action?'POST':'PATCH',{expectedRevision:revision,...fields},true);
  const read=async (ids:string[])=> (await pool.query("SELECT to_jsonb(n) AS node,to_jsonb(s) AS published FROM content_nodes n LEFT JOIN published_snapshots s ON s.node_id=n.id WHERE n.id=ANY($1::uuid[]) OR n.parent_id=ANY($1::uuid[]) ORDER BY n.id",[ids])).rows;
  const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
  const row=(rows:any[],id:string)=>rows.find(x=>x.node.id===id);
  const draft=(r:any)=>r?.node?.draft_content;
  const mark=(r:any)=>draft(r)?.details?.timelineBase;
  const offset=(r:any)=>draft(r)?.details?.relativeYears;
  const rev=(r:any)=>r?.node?.draft_revision;
  const active=(rows:any[],id:string)=>rows.filter(r=>r.node.kind==='periodization'&&r.node.parent_id===id&&r.node.deleted_at===null);
  const screen=(id:string)=>request('/api/public/series/'+id+'/screen/timeline/'+id);
  const detail=(id:string)=>request('/api/public/items/'+id);
  const order=(id:string,orderedIds:string[],expectedRevisions:Record<string,number>)=>request('/api/admin/order','POST',{kind:'periodization',parentId:id,orderedIds,expectedRevisions},true);
  const publicIds=(s:Awaited<ReturnType<typeof request>>)=>Array.isArray(s.value)?s.value.filter((r:any)=>r.kind==='periodization'||r.kind==='event').map((r:any)=>r.id).sort():[];
  const noLeak=(r:Awaited<ReturnType<typeof request>>,forbidden:string[])=>forbidden.every(v=>!r.raw.includes(v));
  try {
    const sid=(await must(create('series',null,'series'),201)).id;
    await must(write(sid,'publish',1),200);
    const root=(await must(create('periodization',sid,'root',{relativeYears:'0'}),201)).id;
    const secondary=condition==='最後の区分削除再作成'?null:(await must(create('periodization',sid,'secondary',{relativeYears:'12'}),201)).id;
    const isPublication=['基準公開版なし','基準より早い公開','基準と同時公開','基準非公開化','基準公開後ろ倒し','非基準非公開化','下書き公開分離'].includes(condition);
    const scope=[sid];let foreign:string|null=null;
    let statuses:number[]=[];let state=false,conversion=false,publicOK=false,privacy=false;
    let before:any[],after:any[];
    let wrongPublic:Awaited<ReturnType<typeof request>>|null=null;
    let createdId:string|null=null;
    let start=0;
    if(condition==='別系列所属'){
      const foreignSeries=(await must(create('series',null,'foreign-series'),201)).id;scope.push(foreignSeries);
      await must(write(foreignSeries,'publish',1),200);
      foreign=(await must(create('periodization',foreignSeries,'foreign-period',{relativeYears:'0'}),201)).id;
      await must(write(foreign,'publish',1),200);
      before=await read(scope);
      const rejection=await order(sid,[root,foreign],{[root]:1,[foreign]:1});
      wrongPublic=await request('/api/public/series/'+sid+'/screen/detail/'+foreign);
      const entry=await request('/api/admin/series/'+sid+'/editor-entry/periodization/'+foreign,'GET',undefined,true);
      statuses=[rejection.status,wrongPublic.status,entry.status];
      after=await read(scope);
      state=eq(before,after)&&entry.status===200&&entry.value.admitted===false;
      conversion=offset(row(after,root))==='0'&&offset(row(after,secondary))==='12'&&offset(row(after,foreign))==='0'&&mark(row(after,root))==='true'&&mark(row(after,foreign))==='true';
      const s=await screen(sid);
      publicOK=s.status===200&&publicIds(s).length===0&&wrongPublic.status===404;
      privacy=noLeak(s,[root,secondary,foreign,prefix+'-root',prefix+'-secondary',prefix+'-foreign-period'])&&noLeak(wrongPublic,[foreign,prefix+'-foreign-period']);
    }else if(!isPublication){
      before=await read(scope);
      const b=row(before,root),s=secondary?row(before,secondary):null;
      if(condition==='基準年改変'){
        const r=await write(root,'',1,{content:content('changed',{relativeYears:'1'})});statuses=[r.status];
      }else if(condition==='基準識別改変'){
        const c=await create('periodization',sid,'forged',{relativeYears:'0',timelineBase:'true'});
        const e=await write(root,'',1,{content:content('root',{relativeYears:'0',timelineBase:'false'})});
        const f=await write(secondary,'',1,{content:content('secondary',{relativeYears:'12',timelineBase:'true'})});
        statuses=[c.status,e.status,f.status];
      }else if(condition==='基準改名並替'){
        const r=await write(root,'',1,{content:content('renamed',{relativeYears:'0'})});
        const m=await order(sid,[secondary,root],{[root]:2,[secondary]:1});statuses=[r.status,m.status];
      }else if(condition==='基準参照中削除'){
        statuses=[(await write(root,'soft-delete',1)).status];
      }else if(condition==='最後の区分削除再作成'){
        const del=await write(root,'soft-delete',1);
        const fresh=await create('periodization',sid,'new-root');createdId=fresh.status===201?fresh.value.id:null;
        statuses=[del.status,fresh.status];
      }else throw new Error('Unbound lifecycle observation '+condition);
      after=await read(scope);
      const a=row(after,root),sec=secondary?row(after,secondary):null;
      const live=active(after,sid);
      const expectedRoot=createdId??root;
      const onlyRoot=live.filter(r=>mark(r)==='true').length===1&&mark(row(after,expectedRoot))==='true'&&offset(row(after,expectedRoot))==='0';
      conversion=onlyRoot&&(!secondary||offset(sec)==='12');
      if(condition==='基準改名並替'){
        state=live.length===2&&draft(a)?.title===prefix+'-renamed'&&a.node.sort_order===1&&sec?.node.sort_order===0&&rev(a)===3&&rev(sec)===2&&eq(a.published,b.published)&&eq(sec.published,s.published)&&onlyRoot;
      }else if(condition==='最後の区分削除再作成'){
        const fresh=createdId?row(after,createdId):null;
        state=!!fresh&&createdId!==root&&a.node.deleted_at!==null&&rev(a)===2&&eq(draft(a),draft(b))&&live.length===1&&rev(fresh)===1&&fresh.node.parent_id===sid&&!fresh.node.is_public&&fresh.published===null&&onlyRoot;
      }else state=eq(before,after);
      const ids=after.filter(r=>r.node.kind==='periodization').map(r=>r.node.id);
      const view=await screen(sid),details=await Promise.all(ids.map(detail));
      publicOK=view.status===200&&publicIds(view).length===0&&details.every(r=>r.status===404);
      const forbidden=[...ids,...after.filter(r=>r.node.kind==='periodization').map(r=>draft(r).title)];
      privacy=noLeak(view,forbidden)&&details.every(r=>noLeak(r,forbidden));
    }else{
      if(!secondary)throw new Error('Secondary fixture required');
      const isEarly=condition==='基準より早い公開',isEqual=condition==='基準と同時公開';
      const noBase=condition==='基準公開版なし';
      if(!noBase){
        await must(write(root,'publish',1),200);
        // Scheduled base uses a future instant, not wall clock races.
        start=Date.now()+3600000;
        if(isEarly||isEqual||condition==='基準公開後ろ倒し'){
          await must(write(root,'visibility',1,{isPublic:true,publicSince:start}),200);
        }
      }
      if(['基準非公開化','基準公開後ろ倒し','非基準非公開化','下書き公開分離'].includes(condition)){
        if(condition==='基準公開後ろ倒し'){
          // The two scheduled starts must be equal. Existing snapshot API
          // requires a publish before changing visibility; fixture temporarily
          // uses an effective base, then schedules the secondary then base.
          await must(write(root,'visibility',2,{isPublic:true,publicSince:0}),200);
          await must(write(secondary,'publish',1),200);
          await must(write(secondary,'visibility',1,{isPublic:true,publicSince:start}),200);
          await must(write(root,'visibility',3,{isPublic:true,publicSince:start}),200);
        }else await must(write(secondary,'publish',1),200);
      }
      // The API has separate publish and schedule operations. For the
      // scheduled secondary cases prepare an inactive retained snapshot by
      // publishing while the base is effective, hiding the secondary, then
      // moving the base into the future.
      if(isEarly||isEqual){
        await must(write(root,'visibility',2,{isPublic:true,publicSince:0}),200);
        await must(write(secondary,'publish',1),200);
        await must(write(secondary,'visibility',1,{isPublic:false,publicSince:null}),200);
        await must(write(root,'visibility',3,{isPublic:true,publicSince:start}),200);
      }
      before=await read(scope);
      const b=row(before,root),s=row(before,secondary);
      if(noBase)statuses=[(await write(secondary,'publish',rev(s))).status];
      else if(isEarly||isEqual)statuses=[(await write(secondary,'visibility',rev(s),{isPublic:true,publicSince:start+(isEarly?-1:0)})).status];
      else if(condition==='基準非公開化')statuses=[(await write(root,'visibility',rev(b),{isPublic:false,publicSince:null})).status];
      else if(condition==='基準公開後ろ倒し')statuses=[(await write(root,'visibility',rev(b),{isPublic:true,publicSince:start+1})).status];
      else if(condition==='非基準非公開化')statuses=[(await write(secondary,'visibility',rev(s),{isPublic:false,publicSince:null})).status];
      else if(condition==='下書き公開分離'){
        statuses=[(await write(root,'',rev(b),{content:content('new-root-title',{relativeYears:'0'})})).status,(await write(secondary,'',rev(s),{content:content('new-secondary-title',{relativeYears:'-20'})})).status];
      }else throw new Error('Unbound publication observation '+condition);
      after=await read(scope);
      const a=row(after,root),t=row(after,secondary);
      const isSuccess=isEqual||condition==='非基準非公開化'||condition==='下書き公開分離';
      conversion=mark(a)==='true'&&offset(a)==='0'&&offset(t)===(condition==='下書き公開分離'?'-20':'12');
      if(!isSuccess)state=eq(before,after);
      else if(isEqual)state=eq(a,b)&&rev(t)===rev(s)+1&&t.node.is_public===true&&new Date(t.node.public_since).getTime()===start&&t.published?.snapshot?.details?.relativeYears==='12';
      else if(condition==='非基準非公開化')state=eq(a,b)&&rev(t)===rev(s)+1&&t.node.is_public===false&&eq(t.published,s.published);
      else state=rev(a)===rev(b)+1&&rev(t)===rev(s)+1&&draft(a).title===prefix+'-new-root-title'&&draft(t).title===prefix+'-new-secondary-title'&&eq(a.published,b.published)&&eq(t.published,s.published)&&a.node.is_public===b.node.is_public&&t.node.is_public===s.node.is_public&&a.node.public_since===b.node.public_since&&t.node.public_since===s.node.public_since;
      const view=await screen(sid),rootRead=await detail(root),secondaryRead=await detail(secondary);
      const expected=noBase||isEarly||isEqual||condition==='基準公開後ろ倒し'?[]:condition==='非基準非公開化'?[root]:[root,secondary].sort();
      publicOK=view.status===200&&eq(publicIds(view),expected)&&rootRead.status===(expected.includes(root)?200:404)&&secondaryRead.status===(expected.includes(secondary)?200:404);
      if(condition==='下書き公開分離'){
        publicOK=publicOK&&rootRead.value?.content?.title===prefix+'-root'&&secondaryRead.value?.content?.title===prefix+'-secondary'&&secondaryRead.value?.content?.details?.relativeYears==='12';
      }
      const forbidden=[prefix+'-new-root-title',prefix+'-new-secondary-title',...(!expected.includes(root)?[root,prefix+'-root']:[]),...(!expected.includes(secondary)?[secondary,prefix+'-secondary']:[])];
      privacy=noLeak(view,forbidden)&&noLeak(rootRead,forbidden)&&noLeak(secondaryRead,forbidden);
    }
    const isReject=['別系列所属','基準年改変','基準識別改変','基準参照中削除','基準公開版なし','基準より早い公開','基準非公開化','基準公開後ろ倒し'].includes(condition);
    const result=condition==='別系列所属'?(eq(statuses,[400,404,200])?'拒否':'失敗'):statuses.every(x=>x===400)?'拒否':statuses.every(x=>x===200||x===201)?'成功':'失敗';
    const output={'出力.結果':result,'出力.状態一致':state,'出力.公開一致':publicOK,'出力.換算一致':conversion,'出力.非漏出':privacy};
    console.info('CAT lifecycle observation '+JSON.stringify({condition,statuses,expectedReject:isReject,output}));
    return output;
  }finally{await pool.end();}
}

async function observeRemaining(condition:string) {
  if(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB!=='1'||process.env.NODE_ENV==='production')throw new Error('Disposable DB required');
  const api=process.env.HTTP_API_URL;
  if(!api||!/^http:\/\/127\.0\.0\.1:\d+$/.test(api))throw new Error('Loopback API required');
  const db=new URL(process.env.DATABASE_URL!);
  if(db.hostname!=='127.0.0.1'||db.pathname!=='/eternalia_t1')throw new Error('Dedicated DB required');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE!,'utf8'));
  const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
  // Search for the converted year 9 must not match a random title.
  const prefix='cat-remaining-'+randomUUID().replaceAll('9','x');
  async function req(path:string,method='GET',body?:unknown,author=false) {
    const res=await fetch(api+path,{method,headers:author?{Cookie:'eternalia_author='+fixture.authorToken,Origin:api,'Content-Type':'application/json'}:{},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const raw=await res.text();return {status:res.status,raw,value:JSON.parse(raw)};
  }
  const content=(name:string,details:Record<string,string>={})=>({title:prefix+'-'+name,body:'',details});
  const create=(kind:string,parentId:string|null,name:string,details:Record<string,string>={})=>req('/api/admin/nodes','POST',{kind,parentId,content:content(name,details)},true);
  const must=async(p:ReturnType<typeof req>,status:number)=>{const r=await p;if(r.status!==status)throw Error('Fixture '+r.status+' '+r.raw);return r.value;};
  const make=async(kind:string,parent:string|null,name:string,details:Record<string,string>={})=>(await must(create(kind,parent,name,details),201)).id as string;
  const pub=(id:string,revision=1)=>must(req('/api/admin/nodes/'+id+'/publish','POST',{expectedRevision:revision},true),200);
  const edit=(id:string,name:string,details:Record<string,string>)=>must(req('/api/admin/nodes/'+id,'PATCH',{expectedRevision:1,content:content(name,details)},true),200);
  const item=(id:string)=>req('/api/public/items/'+id);
  const screen=(sid:string)=>req('/api/public/series/'+sid+'/screen/timeline/'+sid);
  const detail=(sid:string,id:string)=>req('/api/public/series/'+sid+'/screen/detail/'+id);
  const reference=(sid:string,kind:string,id:string)=>req('/api/admin/series/'+sid+'/references/'+kind+'/'+id,'GET',undefined,true);
  const get=(r:Awaited<ReturnType<typeof req>>,id:string)=>Array.isArray(r.value)?r.value.find((n:any)=>n.id===id):undefined;
  const details=(r:Awaited<ReturnType<typeof req>>,id:string)=>get(r,id)?.content?.details;
  const eq=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
  const snapshot=async(sid:string)=> (await pool.query("SELECT to_jsonb(n) AS node,to_jsonb(p) AS snapshot FROM content_nodes n LEFT JOIN published_snapshots p ON p.node_id=n.id WHERE n.id=$1 OR n.parent_id=$1 OR n.parent_id IN (SELECT id FROM content_nodes WHERE parent_id=$1) ORDER BY n.id",[sid])).rows;
  const row=(rows:any[],id:string)=>rows.find(r=>r.node.id===id);
  const noLeak=(r:Awaited<ReturnType<typeof req>>,values:string[])=>values.every(x=>!r.raw.includes(x));
  const ids=(r:Awaited<ReturnType<typeof req>>)=>Array.isArray(r.value)?r.value.filter((n:any)=>n.kind==='periodization'||n.kind==='event').map((n:any)=>n.id).sort():[];
  let result='失敗',state=false,publicOK=false,conversion=false,privacy=false;
  let info:Record<string,unknown>={};
  try {
    const sid=await make('series',null,'series');await pub(sid);
    if(condition==='初回同時作成'){
      const before=await snapshot(sid);
      const res=await Promise.all([create('periodization',sid,'a',{relativeYears:'0'}),create('periodization',sid,'b',{relativeYears:'0'})]);
      const rows=await snapshot(sid),periods=rows.filter(r=>r.node.kind==='periodization'&&r.node.deleted_at===null);
      const v=await screen(sid);const rs=await Promise.all(periods.map(r=>item(r.node.id)));
      result=res.every(r=>r.status===201)?'成功':'失敗';
      state=periods.length===2&&periods.every(r=>r.node.parent_id===sid&&r.node.draft_revision===1&&!r.node.is_public&&r.snapshot===null)&&eq(row(before,sid),row(rows,sid))&&periods.filter(r=>r.node.draft_content.details.timelineBase==='true').length===1;
      conversion=periods.length===2&&periods.every(r=>r.node.draft_content.details.relativeYears==='0');
      publicOK=v.status===200&&ids(v).length===0&&rs.every(r=>r.status===404);
      privacy=noLeak(v,periods.flatMap(r=>[r.node.id,r.node.draft_content.title]))&&rs.every(r=>noLeak(r,[prefix+'-a',prefix+'-b']));
      info={statuses:res.map(r=>r.status),periodCount:periods.length};
    } else {
      const base=await make('periodization',sid,'base',{relativeYears:'0'});
      if(condition==='公開区分なし'){
        const before=await snapshot(sid),v=await screen(sid),r=await item(base);
        state=eq(before,await snapshot(sid));result=v.status===200?'成功':'失敗';
        publicOK=v.status===200&&ids(v).length===0&&r.status===404;
        conversion=Array.isArray(v.value)&&!v.value.some((n:any)=>n.content.details.timelineBaseYear!==undefined||n.content.details.timelineBaseId!==undefined);
        privacy=noLeak(v,[base,prefix+'-base'])&&noLeak(r,[base,prefix+'-base']);
      }else if(condition==='導出年範囲境界'){
        const M='9007199254740991',positive=await make('periodization',sid,'positive',{relativeYears:M}),negative=await make('periodization',sid,'negative',{relativeYears:'-'+M});
        const ep=await make('event',positive,'future',{year:M}),en=await make('event',negative,'past',{year:'-'+M});
        for(const id of [base,positive,negative,ep,en])await pub(id);
        const before=await snapshot(sid),v=await screen(sid),p=await item(ep),n=await item(en);
        const positiveYear=details(v,ep)?.timelineBaseYear,negativeYear=details(v,en)?.timelineBaseYear;
        state=eq(before,await snapshot(sid))&&row(before,ep)?.node.draft_content.details.year===M&&row(before,en)?.node.draft_content.details.year==='-'+M;
        publicOK=v.status===200&&p.status===200&&n.status===200&&eq(ids(v),[base,positive,negative,ep,en].sort());
        const contracts:any=await import('../../../../../../packages/contracts/dist/index.js');
        const convert=contracts.timelineYearIn;
        conversion=positiveYear==='18014398509481982'&&negativeYear==='-18014398509481982'&&p.value.content.details.timelineBaseYear===positiveYear&&n.value.content.details.timelineBaseYear===negativeYear&&typeof convert==='function'&&convert(M,M,'-'+M)==='27021597764222973'&&convert('-'+M,'-'+M,M)==='-27021597764222973';
        privacy=noLeak(v,['draft_content','draft_revision','sourceRevision']);
        result=v.status===200?'成功':'失敗';info={positiveYear:positiveYear??null,negativeYear:negativeYear??null,itemStatuses:[p.status,n.status],projectionStatus:v.status};
      }else if(condition==='出来事年欠損'){
        const period=await make('periodization',sid,'period',{relativeYears:'12'}),unset=await make('event',period,'unset'),zero=await make('event',period,'zero',{year:'0'});
        for(const id of [base,period,unset,zero])await pub(id);
        const before=await snapshot(sid),v=await screen(sid),d=await detail(sid,unset),u=await item(unset),z=await item(zero);
        state=eq(before,await snapshot(sid))&&row(before,unset)?.node.draft_content.details.year===undefined&&row(before,zero)?.node.draft_content.details.year==='0'&&row(before,unset)?.snapshot.snapshot.details.year===undefined;
        publicOK=v.status===200&&d.status===200&&u.status===200&&z.status===200&&eq(ids(v),[base,period,unset,zero].sort())&&get(d,unset)?.parentId===period&&get(v,unset)?.parentId===period;
        conversion=details(v,unset)?.year===undefined&&u.value.content.details.year===undefined&&details(v,unset)?.timelineBaseYear===undefined&&details(v,zero)?.year==='0'&&z.value.content.details.year==='0';
        privacy=noLeak(v,['draft_content','draft_revision']);result=publicOK?'成功':'失敗';
        info={unset:details(v,unset)?.year??null,zero:details(v,zero)?.year??null};
      }else if(condition==='公開基準不整合'){
        const period=await make('periodization',sid,'period',{relativeYears:'12'}),e=await make('event',period,'event',{year:'3'});
        for(const id of [base,period,e])await pub(id);
        // Corrupt only this disposable fixture's published marker. Do not mutate
        // production data or the author draft. The reader must fail closed.
        await pool.query("UPDATE published_snapshots SET snapshot=snapshot #- '{details,timelineBase}' WHERE node_id=$1",[base]);
        const before=await snapshot(sid),v=await screen(sid),p=await detail(sid,period),r=await item(e);
        state=eq(before,await snapshot(sid));
        publicOK=[v,p,r].every(x=>x.status>=500);
        conversion=[v,p,r].every(x=>!x.raw.includes('timelineBaseYear')&&!x.raw.includes('relativeYears'));
        privacy=[v,p,r].every(x=>noLeak(x,[base,period,e,prefix+'-base',prefix+'-period',prefix+'-event']));
        result=v.status>=500?'失敗':'成功';info={statuses:[v.status,p.status,r.status]};
      }else if(condition==='非公開対象取得'){
        const period=await make('periodization',sid,'private-period',{relativeYears:'12'}),e=await make('event',period,'private-event',{year:'3'});
        await pub(base);await pub(e);
        const before=await snapshot(sid),v=await screen(sid),p=await item(period),r=await item(e),d=await detail(sid,e);
        state=eq(before,await snapshot(sid));publicOK=v.status===200&&eq(ids(v),[base])&&[p,r,d].every(x=>x.status===404);
        conversion=details(v,period)===undefined&&details(v,e)===undefined;
        privacy=[v,p,r,d].every(x=>noLeak(x,[period,e,prefix+'-private-period',prefix+'-private-event']));
        result=[p,r,d].every(x=>x.status===404)?'拒否':'失敗';
      }else if(condition==='作者資料参照'){
        const period=await make('periodization',sid,'period',{relativeYears:'12'}),e=await make('event',period,'event',{year:'-3'});
        const otherYear=await make('event',period,'another-event',{year:'-4'});
        await pub(base);await edit(base,'draft-base',{relativeYears:'0'});
        const foreignSeries=await make('series',null,'foreign-series'),foreign=await make('periodization',foreignSeries,'foreign-base',{relativeYears:'0'});
        const before=await snapshot(sid),foreignBefore=await snapshot(foreignSeries);
        const r=await reference(sid,'event',e),p=await reference(sid,'periodization',period),other=await reference(sid,'periodization',foreign);
        const search=await req('/api/admin/series/'+sid+'/references?kind=event&q=9','GET',undefined,true);
        const v=await screen(sid);
        const yr=r.value?.entry?.years,pr=p.value?.entry?.years;
        state=eq(before,await snapshot(sid))&&eq(foreignBefore,await snapshot(foreignSeries));
        publicOK=v.status===200&&eq(ids(v),[base])&&get(v,base)?.content.title===prefix+'-base'&&other.status===200&&other.value.entry===null;
        conversion=r.status===200&&p.status===200&&yr?.local===-3&&yr?.common==='9'&&yr?.baseId===base&&yr?.baseTitle===prefix+'-draft-base'&&pr?.offset===12&&pr?.baseId===base&&pr?.baseTitle===prefix+'-draft-base'&&search.status===200&&Array.isArray(search.value)&&search.value.some((n:any)=>n.id===e)&&!search.value.some((n:any)=>n.id===otherYear);
        privacy=noLeak(v,[period,e,prefix+'-draft-base',prefix+'-period',prefix+'-event',foreign])&&[r,p,search,other].every(x=>noLeak(x,[foreign,prefix+'-foreign-base']));
        result=r.status===200&&p.status===200?'成功':'失敗';info={reference:yr??null,period:pr??null,statuses:[r.status,p.status,other.status,search.status]};
      }else throw Error('Unbound remaining observation '+condition);
    }
    const output={'出力.結果':result,'出力.状態一致':state,'出力.公開一致':publicOK,'出力.換算一致':conversion,'出力.非漏出':privacy};
    console.info('CAT remaining observation '+JSON.stringify({condition,...info,output}));
    return output;
  }finally{await pool.end();}
}
