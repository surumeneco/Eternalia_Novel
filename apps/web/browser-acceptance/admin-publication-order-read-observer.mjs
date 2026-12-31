import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

import { expectedSiblings, selectSiblings, orderTitles, orderApply, gridPath } from './inline-order.mjs';

function metadata(n) {
  return {id:n.id,kind:n.kind,parentId:n.parentId,order:n.order,revision:n.revision,
    draft:{title:n.draft.title},published:n.published?{value:{title:n.published.value.title},
      parentId:n.published.parentId,publishedAt:n.published.publishedAt}:null,
    isPublic:n.isPublic,publicSince:n.publicSince};
}
const sort=xs=>xs.slice().sort((a,b)=>a.id.localeCompare(b.id));
const eq=(a,b)=>{try{assert.deepEqual(a,b);return true;}catch(error){console.log('management projection mismatch',String(error).slice(0,1400));return false;}};
const pubApi=id=>'/api/admin/series/'+encodeURIComponent(id)+'/publication';
const orderApi=(kind,seriesId,parentId)=>'/api/admin/order?'+new URLSearchParams({kind,...(seriesId===null?{}:{seriesId,parentId})});
export async function observeAdminManagementRead(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const post=async(path,data,status=200)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json();};
    const prefix='management-read-'+randomUUID(),heavy='UNNEEDED-MANAGEMENT-BODY-'+prefix+'-'+ 'x'.repeat(60000);
    const add=async(kind,parentId,suffix)=>(await post('/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:heavy,details:{}}},201)).id;
    // Keep the seeded route fixtures unchanged. Add another branch of the
    // same series and a foreign world so sibling and series scopes differ.
    const foreign=await add('series',null,'foreign'),foreignVolume=await add('volume',foreign,'foreign-volume');
    // Match the shared CI database even when this suite runs alone.
    await add('series',null,'foreign');
    const branchVolume=await add('volume',f.seriesA,'other-volume'),branchPart=await add('part',branchVolume,'other-part');
    const branchChapter=await add('chapter',branchPart,'other-chapter');
    const sibling=await add('chapter',f.part,'sibling'),deleted=await add('chapter',f.part,'deleted');
    await post('/api/admin/nodes/'+deleted+'/soft-delete',{expectedRevision:1});
    await post('/api/admin/nodes/'+sibling+'/publish',{expectedRevision:1});
    const moved=await add('tip',f.category,'moved-tip');
    await post('/api/admin/nodes/'+moved+'/publish',{expectedRevision:1});
    await post('/api/admin/nodes/'+moved+'/move-category',{expectedRevision:2,targetCategoryId:f.hiddenCategory});
    const initial=await ctx.request.get(base+'/api/admin/nodes');assert.equal(initial.status(),200);
    const fullBytes=(await initial.body()).length,before=await initial.json(),byId=new Map(before.map(n=>[n.id,n]));
    const chain=node=>{const out=[],seen=new Set();while(node&&!seen.has(node.id)){out.unshift(node);seen.add(node.id);node=node.parentId?byId.get(node.parentId):undefined;}return out;};
    const seriesRows=before.filter(n=>chain(n)[0]?.id===f.seriesA),scopes=[['series',null,null],['volume',f.seriesA,f.seriesA],['part',f.seriesA,f.volume],['chapter',f.seriesA,f.part],['category',f.seriesA,f.seriesA],['tipSection',f.seriesA,f.tip],['language',f.seriesA,f.seriesA],['grammar',f.seriesA,f.language],['periodization',f.seriesA,f.seriesA],['event',f.seriesA,f.period]];
    const first=await ctx.request.get(base+pubApi(f.seriesA)),second=await ctx.request.get(base+orderApi('chapter',f.seriesA,f.part));
    const supported=first.status()===200&&second.status()===200;
    if(!supported){assert.equal(first.status(),404);assert.equal(second.status(),404);}
    const results=[];let protectedScope=false,metadataPreserved=false;
    if(supported){
      const check=async(label,url,expected)=>{const r=await ctx.request.get(base+url);assert.equal(r.status(),200,await r.text());const rows=await r.json();results.push({label,rows:rows.length,bytes:(await r.body()).length,exact:eq(sort(rows),sort(expected.map(metadata))),clock:Number(r.headers()['x-eternalia-server-time'])>0,noStore:r.headers()['cache-control']==='no-store'});return rows;};
      const publishedRows=await check('publication',pubApi(f.seriesA),seriesRows);
      const m=publishedRows.find(n=>n.id===moved),original=byId.get(moved);
      metadataPreserved=m?.parentId===f.hiddenCategory&&m?.published?.parentId===f.category&&m?.revision===original.revision&&m?.published?.publishedAt===original.published.publishedAt;
      for(const [kind,sid,parent] of scopes){
        const siblings=before.filter(n=>n.kind===kind&&n.parentId===parent);
        const ancestors=parent===null?[]:chain(byId.get(parent));
        await check(kind,orderApi(kind,sid,parent),[...ancestors,...siblings]);
      }
      const unknown=randomUUID();
      const invalid=await Promise.all([orderApi('word',f.seriesA,f.language),'/api/admin/order?kind=chapter','/api/admin/order?kind=series&seriesId='+f.seriesA].map(url=>ctx.request.get(base+url)));
      const absent=await Promise.all([pubApi(unknown),pubApi(f.volume),pubApi('bad-id'),orderApi('chapter',f.seriesB,f.part),orderApi('chapter',f.seriesA,f.volume),orderApi('chapter',f.seriesA,unknown),orderApi('chapter',f.seriesA,'bad-id')].map(async url=>{const r=await ctx.request.get(base+url);return r.status()===200&&(await r.json()).length===0;}));
      const denied=await Promise.all([anon,outsider].flatMap(c=>[pubApi(f.seriesA),orderApi('chapter',f.seriesA,f.part)].map(url=>c.request.get(base+url))));
      protectedScope=invalid.every(r=>r.status()===400)&&absent.every(Boolean)&&denied.every(r=>r.status()===401);
    }
    const page=await ctx.newPage(),observations=[];
    const visit=async(label,path,url,ready,inspect)=>{
      const requests=[];const capture=r=>{const u=new URL(r.url());if(r.method()==='GET'&&u.origin===base&&u.pathname.startsWith('/api/admin/'))requests.push(u.pathname+u.search);};
      page.on('request',capture);
      const [response]=await Promise.all([page.waitForResponse(r=>r.request().method()==='GET'&&r.url()===base+(supported?url:'/api/admin/nodes')&&r.status()===200),page.goto(base+path)]);
      await response.finished();await ready.waitFor();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const exact=await inspect();
      page.off('request',capture);
      observations.push({label,exact,dedicated:requests.filter(x=>x===url).length,full:requests.filter(x=>x==='/api/admin/nodes').length});
    };
    const row=page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+moved+'"]')});
    await visit('publication','/admin/series/'+f.seriesA+'/publication',pubApi(f.seriesA),row,async()=>{
      const ids=await page.locator('.publication-row input[type=checkbox]').evaluateAll(els=>els.map(e=>e.value).sort());
      return eq(ids,seriesRows.filter(n=>n.kind!=='series').map(n=>n.id).sort())&&
        (await row.locator('.publication-effective-status').innerText())==='可'&&
        (await row.locator('.publication-effective-status').getAttribute('aria-label')).includes('閲覧可能');
    });
    for(const [kind,sid,parent] of scopes){
      const path=gridPath(sid,kind,parent), gridApi=kind==='tipSection'
        ? '/api/admin/editor-context?mode=edit&seriesId='+sid+'&kind=tip&id='+parent
        : '/api/admin/grid/'+kind+(sid?'?seriesId='+sid:'');
      const {labels:titles}=expectedSiblings(before,kind,parent);
      const list=orderTitles(page);
      await visit(kind,path,gridApi,list.first(),async()=>{
        if(kind==='tipSection')return eq(await list.allInnerTexts(),titles);
        await selectSiblings(page,parent);
        if(!eq(await list.allInnerTexts(),titles))return false;
        if(titles.length>1){
          const baseline=page.waitForResponse(r=>r.request().method()==='GET'&&r.url()===base+orderApi(kind,sid,parent));
          await page.locator('.adjacent-order-actions button').nth(1).click();
          assert.equal((await baseline).status(),200);
          await orderApply(page).waitFor();
          await page.getByRole('button',{name:'変更を取り消す',exact:true}).click();
        }
        return eq(await list.allInnerTexts(),titles);
      });
    }
    const after=await ctx.request.get(base+'/api/admin/nodes');assert.equal(after.status(),200);
    const unchanged=eq(sort(await after.json()),sort(before));
    const result={'出力.取得範囲と項目の限定':supported&&results.length===11&&results.every(r=>r.exact&&r.clock&&r.noStore)&&observations.every(r=>r.dedicated>0&&r.full===0),
      '出力.作者認可と不正scopeの境界':protectedScope,
      '出力.公開管理と10種並べ替えの維持':observations.length===11&&observations.every(r=>r.exact),
      '出力.公開祖先と改訂および永続データの維持':unchanged&&(supported?metadataPreserved:true)};
    console.log('management read evidence',JSON.stringify({supported,fullBytes,results,observations,protectedScope,metadataPreserved,unchanged}));
    console.log('management read observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
