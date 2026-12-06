/** U20/230/R23: actual canonical reader routes, stable-ID resolution and author links. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
export async function observeReaderRoute(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const anon=await browser.newContext({locale:'ja-JP',viewport:{width:1280,height:844}}),author=await browser.newContext({locale:'ja-JP'});
    await author.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await anon.newPage(),admin=await author.newPage();
    const read=async()=>{const r=await author.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const before=await read(), root='/series/'+f.seriesA;
    const story=root+'/stories',volume=story+'/'+f.volume,part=volume+'/parts/'+f.part;
    const settings=root+'/settings',category=settings+'/'+f.category,tip=category+'/'+f.tip;
    const dictionaries=root+'/dictionaries',language=dictionaries+'/'+f.language,timeline=root+'/timeline',period=timeline+'/periods/'+f.period;
    const routes=[[f.seriesA,root],[f.volume,volume],[f.part,part],[f.chapter,part+'/chapters/'+f.chapter],[f.category,category],[f.tip,tip],[f.section,tip+'/sections/'+f.section],[f.language,language],[f.word,language+'/words/'+f.word],[f.grammar,language+'/grammar/'+f.grammar],[f.period,period],[f.event,period+'/events/'+f.event]];
    const legacy=['/stories','/tips','/dictionaries','/timeline',...['stories','tips','dictionaries','timeline'].map(x=>'/'+x+'/'+f.seriesA),'/read/'+f.chapter,'/items/'+f.tip];
    let retired=true;
    for(const path of legacy){const r=await anon.request.get(base+path,{maxRedirects:0});if(r.status()!==404)retired=false;}
    let canonical=true,privacy=true,jump=true,creation=true;
    const secrets=[f.prefix+'-private-content',f.prefix+'-private-tip',f.prefix+'-unpublished-tip',f.prefix+'-scheduled-secret',f.prefix+'-unpublished-draft-body',f.prefix+'-unpublished-draft-title'];
    const forbidden=body=>secrets.some(s=>body.includes(s));
    for(const [id,path] of routes){
      const projected=await anon.request.get(base+'/api/public/items/'+id);assert.equal(projected.status(),200);
      const title=(await projected.json()).content.title;
      const response=await page.goto(base+path);await page.locator('main').getByRole('heading',{name:title,exact:true}).first().waitFor();
      canonical&&=response.status()===200&&new URL(page.url()).pathname===path&&await page.locator('main a[href^="/read/"],main a[href^="/items/"],main a[href^="/stories"],main a[href^="/tips"],main a[href^="/dictionaries"],main a[href^="/timeline"]').count()===0;
      privacy&&=!forbidden(await page.locator('main').innerText())&&await page.locator('main .author-create-link,main .author-edit-link').count()===0;
      const redirect=await anon.request.get(base+'/jump/'+id,{maxRedirects:0});
      jump&&=redirect.status()===302&&new URL(redirect.headers().location,base).pathname===path;
    }
    const wrong=['/series/'+f.seriesB+'/settings/'+f.category+'/'+f.tip,part+'/chapters/'+f.scheduled,category+'/'+f.unpublishedTip];
    for(const path of wrong){await page.goto(base+path);await page.locator('main [role="alert"]').waitFor();privacy&&=!forbidden(await page.locator('main').innerText())&&await page.locator('main article').count()===0;}
    let hiddenMessage;
    for(const id of [f.hiddenTip,f.unpublishedTip,f.scheduled,randomUUID()]){
      const r=await page.goto(base+'/jump/'+id);const message=await page.locator('main h1').innerText();
      hiddenMessage??=message;privacy&&=r.status()===404&&message===hiddenMessage&&!forbidden(await page.locator('main').innerText());
    }
    const links=[['/series','/admin/series/create'],[story,'/admin/series/'+f.seriesA+'/create/volume/'+f.seriesA],[settings,'/admin/series/'+f.seriesA+'/create/category/'+f.seriesA],[dictionaries,'/admin/series/'+f.seriesA+'/create/language/'+f.seriesA],[timeline,'/admin/series/'+f.seriesA+'/create/periodization/'+f.seriesA]];
    for(const [path,target] of links){
      await admin.goto(base+path);await admin.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      const link=admin.locator('main .author-create-link[href="'+target+'"]');
      // Author auth revalidation can be asynchronous. Wait for the existing author menu.
      await admin.locator('#global-navigation button[data-author-logout]').waitFor();
      try{await link.waitFor({timeout:2000});}catch{}
      creation&&=await link.count()===1;
      await page.goto(base+path);creation&&=await page.locator('main .author-create-link').count()===0;
    }
    await page.goto(base+'/');await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    let retry=false; const link=page.locator('main a[href="/jump/'+f.chapter+'"]').first();await link.waitFor();
    const routePattern='**/api/public/items/'+f.chapter+'/path';
    await page.route(routePattern,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"unavailable"}'}));
    const failed=page.waitForResponse(r=>r.url().endsWith('/api/public/items/'+f.chapter+'/path')&&r.status()===503);
    await link.click();await failed;await page.waitForURL(u=>u.pathname==='/jump/'+f.chapter);
    const button=page.locator('main').getByRole('button',{name:'再試行',exact:true});
    // URL commit alone does not guarantee that Nuxt has rendered the new page.
    await page.locator('main [role="alert"]').waitFor();
    const heading=await page.locator('main h1').innerText();
    if(await button.count()){
      await page.unroute(routePattern);
      await button.click();await page.waitForURL(u=>u.pathname===part+'/chapters/'+f.chapter);
      const target=page.getByRole('heading',{name:f.prefix+'-chapter-A',exact:true});
      await target.waitFor();
      retry=heading==='読み込めませんでした'&&await target.count()===1;
    }
    console.log('jump retry observation',JSON.stringify({heading,retry,path:new URL(page.url()).pathname,body:(await page.locator('main').innerText()).slice(0,300)}));
    const stable=ns=>JSON.stringify([...ns].sort((a,b)=>a.id.localeCompare(b.id)));
    const out={'出力.旧閲覧経路廃止':retired,'出力.正規閲覧経路':canonical,'出力.公開境界維持':privacy,'出力.ジャンプ正規化':jump,'出力.作成導線維持':creation,'出力.閲覧時変更なし':stable(before)===stable(await read()),'出力.ジャンプ失敗再試行':retry};
    console.log('reader route observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
