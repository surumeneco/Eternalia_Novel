import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { publicTree } from '@eternalia/contracts';

const kinds={
  series:['series'],volume:['series','volume'],part:['series','volume','part'],
  chapter:['series','volume','part','chapter'],category:['series','category','tip'],
  tip:['series','category','tip'],tipSection:['series','category','tip','tipSection'],
  language:['series','language'],word:['series','language','word'],grammar:['series','language','grammar'],
  periodization:['series','periodization'],event:['series','periodization','event'],
};
const paths={volume:'stories/volumes',part:'stories/parts',chapter:'stories/chapters',
  category:'settings/categories',tip:'settings/tips',
  language:'dictionaries',word:'dictionaries/words',grammar:'dictionaries/grammar',
  periodization:'timeline/periods',event:'timeline/events'};
const api=(kind,id)=>'/api/admin/grid/'+kind+(id?'?seriesId='+encodeURIComponent(id):'');
const keys=(kind,target)=>kind==='word'?['meanings']:kind==='tip'&&target==='tip'?['tagIds','tags']:
  kind==='language'?(target==='word'?['characters','wordClasses']:target==='language'?['usagePeriod']:[]):
  kind==='periodization'?['relativeYears','timelineBase']:kind==='event'?['year']:[];
function expected(node,target){
  const details=Object.fromEntries(keys(node.kind,target).filter(k=>node.draft.details[k]!==undefined).map(k=>[k,node.draft.details[k]]));
  return {id:node.id,kind:node.kind,parentId:node.parentId,order:node.order,
    draft:{title:node.draft.title,details},
    published:node.published?{value:{title:node.published.value.title},publishedAt:node.published.publishedAt,
      parentId:node.published.parentId}:null,isPublic:node.isPublic,publicSince:node.publicSince,draftUpdatedAt:node.draftUpdatedAt,createdAt:node.createdAt??null};
}
export async function observeAdminGridProjection(requestKind){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const post=async(path,data,status=200)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json();};
    const prefix='grid-'+randomUUID(),heavy='UNNEEDED-GRID-BODY-'+prefix+'-'+ 'x'.repeat(60000);
    const add=async(kind,parentId,suffix,body='',details={})=>(await post('/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body,details}},201)).id;
    const a=await add('series',null,'own',heavy),b=await add('series',null,'other',heavy);
    const v=await add('volume',a,'volume',heavy),p=await add('part',v,'part',heavy),ch=await add('chapter',p,'chapter',heavy);
    const c=await add('category',a,'old-category','',{presets:'[]'}),c2=await add('category',a,'new-category','',{presets:'[]'});
    const t=await add('tip',c,'tip',heavy),s=await add('tipSection',t,'section',heavy);
    const pos=randomUUID();
    const l=await add('language',a,'language',heavy,{usagePeriod:'test-usage',wordClasses:JSON.stringify([{id:pos,name:'名詞',description:''}])});
    const w=await add('word',l,'word','',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition:'sense-search-'+prefix,etymologies:[]}])});
    const g=await add('grammar',l,'grammar',heavy);
    const per=await add('periodization',a,'period',heavy,{relativeYears:'0'}),ev=await add('event',per,'event',heavy,{year:'3'});
    await add('volume',b,'foreign-volume',heavy);
    const deleted=await add('volume',a,'deleted',heavy);
    await post('/api/admin/nodes/'+deleted+'/soft-delete',{expectedRevision:1});
    for(const id of [a,v,p,ch,c,c2,t,s])await post('/api/admin/nodes/'+id+'/publish',{expectedRevision:1});
    await post('/api/admin/nodes/'+c2+'/visibility',{expectedRevision:2,isPublic:false,publicSince:null});
    await post('/api/admin/nodes/'+t+'/move-category',{expectedRevision:2,targetCategoryId:c2});
    const all=await ctx.request.get(base+'/api/admin/nodes');assert.equal(all.status(),200);
    const fullBytes=(await all.body()).length,old=await all.json(),byId=new Map(old.map(n=>[n.id,n]));
    assert.equal(byId.get(t).parentId,c2);assert.equal(byId.get(t).published.parentId,c);
    const within=n=>{const seen=new Set();while(n){if(seen.has(n.id))return false;seen.add(n.id);if(n.id===a)return true;n=byId.get(n.parentId);}return false;};
    if (requestKind) {
      const client = requestKind === '未認証' ? anon : requestKind === '作者以外' ? outsider : ctx;
      const series = requestKind === '系列未指定' ? null : requestKind === '系列外の親' ? v : a;
      const response = await client.request.get(base + api('chapter',series));
      const text = await response.text();
      const data = JSON.parse(text);
      if (response.status() === 200) {
        assert.ok(Array.isArray(data));
        if (series === a) {
          const eligible = old.filter(n => kinds.chapter.includes(n.kind) && within(n));
          const sorted = rows => rows.slice().sort((a,b) => a.id.localeCompare(b.id));
          assert.deepEqual(sorted(data),sorted(eligible.map(n => expected(n,'chapter'))));
        } else assert.deepEqual(data,[]);
      } else assert.ok(!text.includes(prefix) && !text.includes(ch));
      return {'出力.応答':response.status(), '出力.対象章':Array.isArray(data) && data.some(n => n.id === ch)};
    }
    const first=await ctx.request.get(base+api('chapter',a)),supported=first.status()===200;
    if(!supported)assert.equal(first.status(),404);
    const results=[];
    let protection=false,publication=false;
    if(supported){
      for(const kind of Object.keys(kinds)){
        const r=await ctx.request.get(base+api(kind,kind==='series'?null:a));
        assert.equal(r.status(),200,await r.text());const data=await r.json();
        const want=old.filter(n=>kinds[kind].includes(n.kind)&&(kind==='series'?n.parentId===null:within(n))).map(n=>expected(n,kind));
        const sorted=xs=>xs.slice().sort((a,b)=>a.id.localeCompare(b.id));
        let exact=true;try{assert.deepEqual(sorted(data),sorted(want));}catch(error){exact=false;console.log('grid projection mismatch',kind,String(error).slice(0,1600));}
        results.push({kind,rows:data.length,bytes:(await r.body()).length,exact,clock:Number(r.headers()['x-eternalia-server-time'])>0,noStore:r.headers()['cache-control']==='no-store'});
        if(kind==='category'){const moved=data.find(n=>n.id===t);publication=moved?.parentId===c2&&moved?.published?.parentId===c&&moved?.published?.publishedAt===byId.get(t).published.publishedAt;}
      }
      const invalid=await Promise.all([api('chapter',null),api('series',a),api('unknown',a)].map(path=>ctx.request.get(base+path)));
      const absent=await Promise.all([v,randomUUID(),'not-an-id'].map(async id=>{const r=await ctx.request.get(base+api('chapter',id));return r.status()===200&&(await r.json()).length===0;}));
      const denied=await Promise.all([anon,outsider].map(c=>c.request.get(base+api('chapter',a))));
      protection=invalid.every(r=>r.status()===400)&&absent.every(Boolean)&&denied.every(r=>r.status()===401);
    }
    const page=await ctx.newPage(),root='/admin/series/'+a;
    const ids={series:a,volume:v,part:p,chapter:ch,category:c,tip:t,tipSection:s,language:l,word:w,grammar:g,periodization:per,event:ev};
    const observations=[];
    for(const kind of Object.keys(kinds)){
      const section=kind==='tipSection';
      const path=section?root+'/settings/tips/'+t+'/edit':kind==='series'?'/admin/series':root+'/'+paths[kind];
      const projection=section?'/api/admin/editor-context?mode=edit&seriesId='+a+'&kind=tip&id='+t:api(kind,kind==='series'?null:a);
      const requests=[];const capture=r=>{if(r.url().startsWith(base+'/api/admin/'))requests.push(new URL(r.url()).pathname);};
      page.on('request',capture);
      const [response]=await Promise.all([page.waitForResponse(r=>r.url()===base+(supported?projection:'/api/admin/nodes')&&r.status()===200),page.goto(base+path+'?series='+b)]);
      await response.finished();
      if(section){
        const child=page.locator('.tip-section-list [data-child="'+s+'"] .child-name');
        await child.waitFor();
        page.off('request',capture);
        observations.push({kind,scoped:await child.innerText()===byId.get(s).draft.title,
          grid:requests.filter(x=>x==='/api/admin/editor-context').length,full:requests.filter(x=>x==='/api/admin/nodes').length});
        continue;
      }
      const row=page.locator('main .admin-node-grid tbody tr').filter({has:page.locator('th[scope=row]').filter({hasText:byId.get(ids[kind]).draft.title})}).first();
      // The setting may require selecting the parent; one parent is
      // automatically selected only if there is exactly one available.
      await row.waitFor();
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      page.off('request',capture);
      const scoped=kind==='series'||!(await page.locator('main .admin-node-grid').innerText()).includes(prefix+'-foreign-volume');
      observations.push({kind,scoped,grid:requests.filter(x=>x==='/api/admin/grid/'+kind).length,full:requests.filter(x=>x==='/api/admin/nodes').length});
      if(kind==='category'){
        const publicRows=publicTree({nodes:old.filter(n=>['series','category','tip'].includes(n.kind))},a,Date.now());
        for(const cat of [c,c2]){
          const r=page.locator('main .admin-node-grid tbody tr').filter({has:page.locator('th[scope=row]').filter({hasText:byId.get(cat).draft.title})});
          const cells=await r.locator('td').allTextContents();
          const managed=old.filter(n=>n.kind==='tip'&&n.parentId===cat).length;
          const published=publicRows.filter(n=>n.kind==='tip'&&n.parentId===cat).length;
          assert.equal(cells[0].trim(),String(managed));assert.equal(cells[1].trim(),String(published));
        }
      }
      if(kind==='word'){
        await page.locator('main input[type=search]').fill('sense-search-'+prefix);
        await row.waitFor();assert.equal(await page.locator('main .admin-node-grid tbody tr').count(),1);
      }
    }
    const after=await ctx.request.get(base+'/api/admin/nodes');assert.equal(after.status(),200);
    assert.deepEqual(await after.json(),old);
    const result={'出力.取得範囲と項目の限定':supported&&results.length===12&&results.every(r=>r.exact&&r.clock&&r.noStore)&&observations.every(r=>r.grid>0&&r.full===0),
      '出力.作者認可と不正scopeの境界':protection,
      '出力.既存12種一覧と所属の維持':observations.length===12&&observations.every(r=>r.scoped),
      '出力.公開祖先と日時および永続データの維持':supported?publication:true};
    console.log('admin grid projection evidence',JSON.stringify({supported,fullBytes,results,observations,publication}));
    console.log('admin grid projection observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
