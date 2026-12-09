import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const api=(series,id)=>'/api/admin/series/'+encodeURIComponent(series)+'/chapters/'+encodeURIComponent(id)+'/preview';
const ui=(series,id)=>'/admin/series/'+encodeURIComponent(series)+'/stories/chapters/'+encodeURIComponent(id)+'/preview';
const eq=(a,b)=>{try{assert.deepEqual(a,b);return true}catch{return false}};
const sorted=xs=>xs.slice().sort((a,b)=>a.id.localeCompare(b.id));
export async function observeAdminChapterPreviewRead(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='preview-read-'+randomUUID(),heavy='UNRELATED-'+prefix+'-'+ 'x'.repeat(60000);
    const post=async(path,data,status=200)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json()};
    const add=async(kind,parentId,title,body=heavy,details={})=>(await post('/api/admin/nodes',{kind,parentId,content:{title,body,details}},201)).id;
    const foreign=await add('series',null,prefix+'-foreign'),volume=await add('volume',foreign,prefix+'-volume'),part=await add('part',volume,prefix+'-part');
    await add('chapter',part,prefix+'-other');await add('chapter',f.part,prefix+'-sibling');
    const deleted=await add('chapter',f.part,prefix+'-deleted');
    await post('/api/admin/nodes/'+deleted+'/soft-delete',{expectedRevision:1});
    const publishedTitle=prefix+'-published',draftTitle=prefix+'-draft',pages=[prefix+'-one',prefix+'-two'];
    const id=await add('chapter',f.part,publishedTitle,prefix+'-PUBLIC-ONLY');
    await post('/api/admin/nodes/'+id+'/publish',{expectedRevision:1});
    const snapshot=async()=>{const r=await ctx.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return {bytes:(await r.body()).length,nodes:await r.json()}};
    // Retain a published snapshot while hiding it from the independent public recent feed.
    // Otherwise the common layout legitimately serializes the public snapshot in SSR.
    const published=(await snapshot()).nodes.find(n=>n.id===id);
    await post('/api/admin/nodes/'+id+'/visibility',{expectedRevision:published.revision,isPublic:false,publicSince:published.publicSince});
    const current=(await snapshot()).nodes.find(n=>n.id===id);
    assert.equal(current.isPublic,false);assert.ok(current.published);
    const recent=await anon.request.get(base+'/api/public/recent');assert.equal(recent.status(),200);
    assert.ok(!(await recent.text()).includes(prefix+'-PUBLIC-ONLY'));
    const patch=await ctx.request.patch(base+'/api/admin/nodes/'+id,{headers:{Origin:base},data:{expectedRevision:current.revision,content:{title:draftTitle,body:pages.join('[[page]]'),pages,details:{note:prefix+'-DETAIL-ONLY'}}}});
    assert.equal(patch.status(),200,await patch.text());
    const before=await snapshot(),target=before.nodes.find(n=>n.id===id);
    const expected={seriesId:f.seriesA,chapterId:id,draft:{title:target.draft.title,body:target.draft.body,pages:target.draft.pages}};
    const response=await ctx.request.get(base+api(f.seriesA,id)),supported=response.status()===200;
    if(!supported)assert.equal(response.status(),404);
    let exact=false,protectedScope=false,bytes=null,noStore=false;
    if(supported){
      exact=eq(await response.json(),{chapter:expected});bytes=(await response.body()).length;noStore=response.headers()['cache-control']==='no-store';
      const absent=await Promise.all([[f.seriesB,id],[foreign,id],[f.seriesA,deleted],[f.seriesA,f.part],[f.seriesA,randomUUID()],['invalid',id],[f.seriesA,'invalid']].map(async ([s,c])=>{const r=await ctx.request.get(base+api(s,c));return r.status()===200&&eq(await r.json(),{chapter:null})}));
      const denied=await Promise.all([anon,outsider].map(c=>c.request.get(base+api(f.seriesA,id))));
      protectedScope=absent.every(Boolean)&&denied.every(r=>r.status()===401);
    }
    const page=await ctx.newPage(),requests=[],writes=[];
    page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/'))return;if(r.method()==='GET')requests.push(u.pathname);else if(!['HEAD','OPTIONS'].includes(r.method()))writes.push(u.pathname)});
    // useFetch may resolve entirely in SSR: capture the actual HTML payload
    // as well as browser requests, rather than requiring a client-side GET.
    const loaded=await page.goto(base+ui(f.seriesA,id));assert.ok(loaded.ok());
    const html=await loaded.text();
    const ssrOverfetch=html.includes('UNRELATED-'+prefix)||html.includes(prefix+'-PUBLIC-ONLY')||html.includes(prefix+'-DETAIL-ONLY');
    await page.locator('.rich-body').first().waitFor();await page.waitForFunction(()=>!!document.querySelector('.reading-pages[data-position="top"]'));
    const titleOk=await page.getByRole('heading',{name:draftTitle,exact:true}).isVisible();
    const first=await page.locator('.rich-body').innerText();
    await page.locator('.reading-pages[data-position="top"]').getByRole('button',{name:'次のページ'}).click();
    const second=await page.locator('.rich-body').innerText(),saved=await page.getByText('保存済みの下書き',{exact:true}).isVisible();
    const visible=titleOk&&saved&&first.includes(pages[0])&&second.includes(pages[1])&&!first.includes('PUBLIC-ONLY');
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const full=requests.filter(x=>x==='/api/admin/nodes').length,dedicated=requests.filter(x=>x===api(f.seriesA,id)).length;
    await page.goto(base+ui(f.seriesB,id));await page.getByText('対象が見つかりません。',{exact:true}).first().waitFor();
    const cross=await page.locator('.rich-content').count()===0&&!(await page.locator('main').innerText()).includes(draftTitle);
    const after=await snapshot(),unchanged=eq(sorted(after.nodes),sorted(before.nodes))&&writes.length===0;
    const result={'出力.取得範囲と項目の限定':supported&&exact&&noStore&&!ssrOverfetch&&full===0,
      '出力.作者認可と不正scopeの境界':protectedScope,
      '出力.保存済み本文とプレビューの維持':visible&&cross,
      '出力.公開稿非取得と永続データの維持':unchanged&&(supported?exact:true)};
    console.log('preview read evidence',JSON.stringify({supported,fullBytes:before.bytes,bytes,exact,noStore,ssrOverfetch,full,dedicated,protectedScope,visible,cross,unchanged}));
    console.log('preview read observed',JSON.stringify(result));return result;
  }finally{await browser.close()}
}
