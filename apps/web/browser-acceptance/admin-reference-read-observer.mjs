import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
const eq=(a,b)=>{try{assert.deepEqual(a,b);return true}catch{return false}};
const sort=xs=>xs.slice().sort((a,b)=>a.id.localeCompare(b.id));
const root=series=>'/api/admin/series/'+encodeURIComponent(series)+'/references';
const search=(series,kind,q,excludeId='')=>root(series)+'?'+new URLSearchParams({kind,q,...(excludeId?{excludeId}:{})});
const detail=(series,kind,id)=>root(series)+'/'+kind+'/'+encodeURIComponent(id);
export async function observeAdminReferenceRead(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const marker='reference-'+randomUUID(),heavy='unrelated-'+marker+'-'+ 'x'.repeat(60000);
    const post=async(path,data,status=201)=>{const r=await ctx.request.post(base+path,{headers:{Origin:base},data});assert.equal(r.status(),status,await r.text());return r.json()};
    const add=async(kind,parentId,title,body='',details={})=>(await post('/api/admin/nodes',{kind,parentId,content:{title,body,details}})).id;
    const category=await add('category',f.seriesA,marker+'-category'),foreignCategory=await add('category',f.seriesB,marker+'-foreign-category');
    const tip=await add('tip',category,marker+'-tip','saved '+marker);
    const section=await add('tipSection',tip,marker+'-section','section-only-'+marker);
    await add('tip',foreignCategory,marker+'-foreign','section-only-'+marker);
    const deleted=await add('tip',category,marker+'-deleted','section-only-'+marker);
    await post('/api/admin/nodes/'+deleted+'/soft-delete',{expectedRevision:1},200);
    await add('chapter',f.part,marker+'-unrelated',heavy);
    const memo=await post('/api/admin/series/'+f.seriesA+'/memos',{title:marker+'-memo',body:'memo-only-'+marker,tags:[]});
    const foreignMemo=await post('/api/admin/series/'+f.seriesB+'/memos',{title:marker+'-foreign-memo',body:'memo-only-'+marker,tags:[]});
    const get=async(path)=>{const r=await ctx.request.get(base+path);assert.equal(r.status(),200,await r.text());return r.json()};
    const before=await get('/api/admin/nodes'),beforeMemos=await get('/api/admin/series/'+f.seriesA+'/memos');
    const probe=await ctx.request.get(base+search(f.seriesA,'tip','section-only-'+marker)),supported=probe.status()===200;
    let exact=false,protectedScope=false,semantics=true,summaryBytes=null,detailBytes=null;
    if(!supported)assert.equal(probe.status(),404);
    if(supported){
      const tipSummary={id:tip,kind:'tip',title:marker+'-tip',parentLabel:marker+'-category'};
      const memoSummary={id:memo.id,kind:'memo',title:marker+'-memo',parentLabel:''};
      const tipDetail=await ctx.request.get(base+detail(f.seriesA,'tip',tip));
      const memoDetail=await ctx.request.get(base+detail(f.seriesA,'memo',memo.id));
      assert.equal(tipDetail.status(),200);assert.equal(memoDetail.status(),200);
      const list=await probe.json(),t=await tipDetail.json(),m=await memoDetail.json();
      summaryBytes=(await probe.body()).length;detailBytes=(await tipDetail.body()).length;
      exact=eq(list,[tipSummary])&&eq(t,{entry:{...tipSummary,body:'saved '+marker,hasSnapshot:false,sections:[{title:marker+'-section',body:'section-only-'+marker}]}})&&
        eq(await get(search(f.seriesA,'memo','memo-only-'+marker)),[memoSummary])&&eq(m,{entry:{...memoSummary,body:'memo-only-'+marker,hasSnapshot:false}})&&
        [probe,tipDetail,memoDetail].every(r=>r.headers()['cache-control']==='no-store');
      const absent=await Promise.all([[f.seriesB,'tip',tip],[f.seriesA,'tip',deleted],[f.seriesA,'word',tip],[f.seriesA,'memo',foreignMemo.id],[f.seriesA,'tip',randomUUID()],[f.seriesA,'tip',f.chapter]].map(async ([s,k,id])=>eq(await get(detail(s,k,id)),{entry:null})));
      const denied=await Promise.all([anon,outsider].flatMap(c=>[search(f.seriesA,'tip',marker),detail(f.seriesA,'tip',tip),search(f.seriesA,'memo',marker),detail(f.seriesA,'memo',memo.id)].map(async p=>(await c.request.get(base+p)).status()===401)));
      protectedScope=absent.every(Boolean)&&denied.every(Boolean)&&eq(await get(search(f.seriesA,'tip','section-only-'+marker,tip)),[])&&eq(await get(search(randomUUID(),'materials',marker)),[]);
      const words=await get(search(f.seriesA,'word',f.prefix+'-visible-word'));
      const years=await get(search(f.seriesA,'event','12'));
      const labels=await get(search(f.seriesA,'tip',marker+'-category'));
      const word=await get(detail(f.seriesA,'word',f.word)),event=await get(detail(f.seriesA,'event',f.event));
      semantics=words.some(x=>x.id===f.word)&&years.some(x=>x.id===f.event)&&labels.some(x=>x.id===tip)&&
        !Object.hasOwn(word.entry,'body')&&word.entry?.parentLabel===f.prefix+'-visible-language'&&event.entry?.years?.local===12&&
        (await get(search(f.seriesA,'materials',''))).length<=100;
    }
    const views=[['stories/chapters',f.chapter],['settings/tips',f.tip],['dictionaries/words',f.word],['timeline/events',f.event]],observations=[];
    for(const [route,id] of views){
      const page=await ctx.newPage(),requests=[],writes=[];
      page.on('request',r=>{const u=new URL(r.url());if(u.origin!==base||!u.pathname.startsWith('/api/admin/'))return;
        if(r.method()==='GET')requests.push(u.pathname);else if(!['HEAD','OPTIONS'].includes(r.method()))writes.push(u.pathname)});
      try{
        const response=await page.goto(base+'/admin/series/'+f.seriesA+'/'+route+'/'+id+'/edit');assert.ok(response.ok());
        const panel=page.locator('.author-reference');await panel.waitFor();
        const title=page.locator('.studio-editor form input[data-field="title"]').first();const original=await title.inputValue(),draft=route==='stories/chapters'?original:original+' pending';
        if(draft!==original)await title.fill(draft);
        await panel.locator('aside.reference-pane').waitFor();
        await panel.locator('select').selectOption('tip');
        await panel.locator('input[type="search"]').fill('section-only-'+marker);
        const button=panel.getByRole('button',{name:'設定：'+marker+'-tip - '+marker+'-category',exact:true});await button.waitFor();await button.click();
        await panel.locator('.reference-detail').getByText('section-only-'+marker,{exact:true}).waitFor();
        const first=await panel.locator('.reference-body').innerText();
        await panel.locator('.reference-back').click();
        const scoped=await panel.getByRole('button').filter({hasText:marker+'-foreign'}).count()===0&&await panel.getByRole('button').filter({hasText:marker+'-deleted'}).count()===0;
        await panel.locator('select').selectOption('memo');await panel.locator('input[type="search"]').fill('memo-only-'+marker);
        const mb=panel.getByRole('button').filter({hasText:marker+'-memo'});await mb.waitFor();await mb.click();
        await panel.locator('.reference-body').getByText('memo-only-'+marker,{exact:true}).waitFor();
        await panel.locator('.reference-back').click();
        const memoScoped=await panel.getByRole('button').filter({hasText:marker+'-foreign-memo'}).count()===0;
        const retained=await title.inputValue()===draft&&writes.length===0;
        observations.push({route,visible:first==='saved '+marker&&scoped&&memoScoped,retained,search:requests.filter(x=>x===root(f.seriesA)).length,detail:requests.filter(x=>x.startsWith(root(f.seriesA)+'/')).length,legacyMemo:requests.filter(x=>x==='/api/admin/series/'+f.seriesA+'/memos').length});
        if(draft!==original)await title.fill(original);
      }finally{await page.close()}
    }
    const unchanged=eq(sort(before),sort(await get('/api/admin/nodes')))&&eq(sort(beforeMemos),sort(await get('/api/admin/series/'+f.seriesA+'/memos')));
    const result={'出力.検索結果と詳細の限定':supported&&exact&&observations.every(x=>x.search>0&&x.detail>=2&&x.legacyMemo===0),
      '出力.作者認可と所属境界':protectedScope,
      '出力.四編集面と入力の維持':observations.length===4&&observations.every(x=>x.visible&&x.retained),
      '出力.検索意味と永続データの維持':semantics&&unchanged};
    console.log('reference read evidence',JSON.stringify({supported,exact,protectedScope,semantics,unchanged,summaryBytes,detailBytes,observations}));
    console.log('reference read observed',JSON.stringify(result));return result;
  }finally{await browser.close()}
}
