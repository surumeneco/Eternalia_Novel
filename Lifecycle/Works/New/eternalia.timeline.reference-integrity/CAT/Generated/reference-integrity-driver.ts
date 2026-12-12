import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import pg from 'pg';

// The current CAT vector exercises the actual author HTTP and PostgreSQL boundary.
export function createDriver() {
  return {
    async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>) {},
    async observeState():Promise<Record<string,unknown>> { return {}; },
    async trigger(_operation:string,input:Record<string,unknown>) {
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
