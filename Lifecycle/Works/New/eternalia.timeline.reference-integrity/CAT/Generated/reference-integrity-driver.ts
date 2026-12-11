import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import pg from 'pg';

// The current CAT vector exercises the actual author HTTP and PostgreSQL boundary.
export function createDriver() {
  return {
    async prepare(_state:Record<string,unknown>,_input:Record<string,unknown>) {},
    async observeState():Promise<Record<string,unknown>> { return {}; },
    async trigger(_operation:string,input:Record<string,unknown>) {
      if (input['入力.条件'] !== '初回作成') throw new Error('Current vector only: initial');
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
