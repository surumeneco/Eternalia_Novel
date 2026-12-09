import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {observeCatalog} from '../../../eternalia.author.series-catalog/CAT/Generated/catalog-observer.mjs';
const require=createRequire(new URL('../../../../../../apps/api/package.json',import.meta.url));
require('reflect-metadata');
const {Pool}=require('pg');
const {NestFactory}=require('@nestjs/core');
const {AppModule}=require('./dist/app.module.js');
const {AuthorMemosService}=require('./dist/author-memos.service.js');
const {CommonMastersService}=require('./dist/common-masters.service.js');
export async function observeCutover() {
  if (!process.env.DATABASE_URL || !['127.0.0.1','localhost'].includes(new URL(process.env.DATABASE_URL).hostname)) throw Error('Disposable loopback PostgreSQL required');
  const db=new Pool({connectionString:process.env.DATABASE_URL});
  const memos=new AuthorMemosService(), masters=new CommonMastersService();
  const p='cutover-'+randomUUID(), memo={title:p,body:'private',tags:[]},tag={group:p,name:'tag',order:0};
  const rejected=async(fn,expected)=>{try{await fn();return false;}catch(e){return expected(e);}};
  let app;
  try {
    const cols=await db.query("SELECT table_name,is_nullable FROM information_schema.columns WHERE table_schema='public' AND column_name='series_id' AND table_name IN ('author_memos','common_master_tags')");
    const rawMemo=await rejected(()=>db.query('INSERT INTO author_memos(id,title) VALUES($1,$2)',[randomUUID(),p]),e=>e.code==='23502');
    const rawTag=await rejected(()=>db.query('INSERT INTO common_master_tags(id,group_name,name) VALUES($1,$2,$3)',[randomUUID(),p,'raw']),e=>e.code==='23502');
    const dbRequired=cols.rows.length===2&&cols.rows.every(r=>r.is_nullable==='NO')&&rawMemo&&rawTag;
    const bad=e=>e?.getStatus?.()===400;
    const denied=await Promise.all([rejected(()=>memos.list(),bad),rejected(()=>memos.create(memo),bad),rejected(()=>masters.list('tags'),bad),rejected(()=>masters.create('tags',tag),bad)]);
    const counts=await db.query('SELECT (SELECT count(*) FROM author_memos WHERE title=$1) AS m,(SELECT count(*) FROM common_master_tags WHERE group_name=$1) AS t',[p]);
    const scopeRequired=denied.every(Boolean)&&counts.rows[0].m==='0'&&counts.rows[0].t==='0';
    app=await NestFactory.create(AppModule,{logger:false});app.setGlobalPrefix('api');await app.listen(0,'127.0.0.1');
    const base=await app.getUrl();
    const statuses=await Promise.all(['/api/admin/memos','/api/admin/masters/tags'].map(path=>fetch(base+path).then(r=>r.status)));
    const legacyGone=statuses.every(s=>s===404);
    const division=await masters.create('classifications',{kind:p,name:'division',value:'v',order:0});
    const divisionOk=(await masters.list('classifications')).some(d=>d.id===division.id)&& (await fetch(base+'/api/admin/masters/classifications')).status===401;
    let preserved=true;
    for(const condition of ['一覧所属分離','タグ一意性','越境書込み拒否','メモ論理削除','シリーズ削除保護','所属不正']){
      const o=await observeCatalog(condition);preserved=Object.values(o).every(Boolean)&&preserved;
    }
    const result={'出力.DB所属必須':dbRequired,'出力.未所属操作拒否':scopeRequired,'出力.旧API廃止':legacyGone,'出力.系列契約維持':preserved,'出力.全体区分維持':divisionOk};
    console.log('CUTOVER_OBSERVATIONS '+JSON.stringify(result));return result;
  }finally{
    await app?.close();
    await db.query('DELETE FROM author_memos WHERE title=$1',[p]);
    await db.query('DELETE FROM common_master_tags WHERE group_name=$1',[p]);
    await db.query('DELETE FROM common_master_divisions WHERE kind=$1',[p]);
    await Promise.all([db.end(),memos.onModuleDestroy(),masters.onModuleDestroy()]);
  }
}
