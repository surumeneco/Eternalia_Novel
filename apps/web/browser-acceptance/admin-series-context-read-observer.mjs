import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeAdminSeriesContextRead(requestKind){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const contextPath=id=>'/api/admin/series/'+encodeURIComponent(id)+'/context';
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:320,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anonymous=await browser.newContext(),outsider=await browser.newContext();
    await outsider.addCookies([{name:'eternalia_author',value:f.outsiderToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const create=async(kind,parentId,title,body='')=>{
      const r=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body,details:{}}}});
      assert.equal(r.status(),201,await r.text());return (await r.json()).id;
    };
    const prefix='context-'+randomUUID(),name=prefix+'-author-name',other=prefix+'-other';
    const a=await create('series',null,name,'a'.repeat(60000));
    const b=await create('series',null,other,'b'.repeat(60000));
    const v=await create('volume',a,prefix+'-volume','v'.repeat(60000));
    const deleted=await create('series',null,prefix+'-deleted');
    const del=await ctx.request.post(base+'/api/admin/nodes/'+deleted+'/soft-delete',{headers:{Origin:base},data:{expectedRevision:1}});
    assert.equal(del.status(),200,await del.text());
    const all=await ctx.request.get(base+'/api/admin/nodes');assert.equal(all.status(),200);
    const fullBytes=(await all.body()).length,old=await all.json();
    assert.equal(old.find(n=>n.id===a).draft.title,name);
    assert.equal(old.find(n=>n.id===deleted),undefined);
    if (requestKind) {
      const client = requestKind === '未認証' ? anonymous : requestKind === '作者以外' ? outsider : ctx;
      const id = { 削除済み:deleted, シリーズ以外:v, 存在しないID:randomUUID() }[requestKind] ?? a;
      const response = await client.request.get(base + contextPath(id));
      const payload = await response.json();
      if (response.status() === 200) {
        assert.deepEqual(Object.keys(payload).sort(),['id','name']);
        assert.equal(payload.id,id);
        assert.equal(response.headers()['cache-control'],'no-store');
        if (payload.name !== null) assert.equal(payload.name,name);
      } else assert.ok(!JSON.stringify(payload).includes(name) && !JSON.stringify(payload).includes(other));
      return {'出力.応答':response.status(), '出力.シリーズ名':payload.name == null ? 'なし' : '対象'};
    }
    const direct=await ctx.request.get(base+contextPath(a));
    const supported=direct.status()===200;
    let projection=false,protection=false,smallBytes=null;
    if(supported){
      smallBytes=(await direct.body()).length;
      const first=await direct.json();
      const second=await ctx.request.get(base+contextPath(b));
      projection=eq(first,{id:a,name})&&second.status()===200&&eq(await second.json(),{id:b,name:other})
        &&smallBytes<fullBytes&&direct.headers()['cache-control']==='no-store';
      const missing=await Promise.all([deleted,v,randomUUID(),'not-an-id'].map(async id=>{
        const r=await ctx.request.get(base+contextPath(id));
        return r.status()===200&&eq(await r.json(),{id,name:null});
      }));
      const denied=await Promise.all([anonymous,outsider].map(c=>c.request.get(base+contextPath(a))));
      protection=missing.every(Boolean)&&denied[0].status()===401&&denied[1].status()===401&&!(await denied[0].text()).includes(name)&&!(await denied[1].text()).includes(name);
    }else{
      assert.equal(direct.status(),404);
      // The old endpoint protects its full collection but cannot yet provide a
      // context-only answer. This is a measured missing-interface condition.
      protection=false;
    }
    const page=await ctx.newPage();const observations=[];
    const root='/admin/series/'+a;
    const settle=async()=>{await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));await page.waitForLoadState('networkidle');};
    for(const suffix of ['/stories','/settings','/masters/tags','/memos']){
      const requests=[];const capture=r=>{if(r.url().startsWith(base+'/api/admin/'))requests.push(new URL(r.url()).pathname+new URL(r.url()).search);};
      page.on('request',capture);
      const response=await page.goto(base+root+suffix+'?series='+b);assert.equal(response.status(),200);
      await settle();page.off('request',capture);
      const html=await page.locator('main nav.topic-path').innerText();
      observations.push({suffix,scope:html.includes(name)&&!html.includes(other),contextReads:requests.filter(p=>p===(suffix==='/stories'?'/api/admin/grid/volume?seriesId='+a:suffix==='/settings'?'/api/admin/grid/category?seriesId='+a:contextPath(a))).length,fullReads:requests.filter(p=>p==='/api/admin/nodes').length});
    }
    // Series home has its own loading/empty/error contract, but consumes the
    // same small endpoint. Verify rendered SSR body as well as client result.
    const response=await page.goto(base+root);assert.equal(response.status(),200);await settle();
    const home=(await page.locator('main h1').innerText())===name&&await page.locator('main .admin-areas a').count()===7;
    const failPath='**/api/admin/grid/volume?seriesId='+a;
    let failures=0;
    await page.route(failPath,r=>{failures++;return r.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503}'});});
    await page.goto(base+root+'/stories');await settle();
    const hidden=failures>0&&!(await page.locator('main nav.topic-path').innerText()).includes(name)&&await page.locator('main .grid-controls').count()===0;
    const retry=page.locator('main [role=alert] button').filter({hasText:'再試行'});
    await page.unroute(failPath);await retry.click();await page.locator('main .grid-controls').first().waitFor();await settle();
    const recovered=(await page.locator('main nav.topic-path').innerText()).includes(name);
    const after=await ctx.request.get(base+'/api/admin/nodes');assert.equal(after.status(),200);
    const unchanged=eq((await after.json()).filter(n=>[a,b,v].includes(n.id)),old.filter(n=>[a,b,v].includes(n.id)));
    const result={'出力.対象シリーズ名のみの取得':projection&&observations.every(o=>o.contextReads>0&&o.fullReads===0),
      '出力.認証認可と不存在の境界':protection,
      '出力.管理画面の所属と取得失敗復旧':observations.every(o=>o.scope)&&home&&hidden&&recovered&&unchanged};
    console.log('admin series context evidence',JSON.stringify({supported,fullBytes,smallBytes,observations,home,hidden,recovered,unchanged}));
    console.log('admin series context observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
