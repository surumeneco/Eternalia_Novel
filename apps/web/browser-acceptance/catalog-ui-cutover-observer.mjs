import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
export async function observeCatalogUiCutover(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage(),a='/admin/series/'+f.seriesA,b='/admin/series/'+f.seriesB;
    const status=[];
    for(const path of ['/studio/memos','/admin/masters/tags'])status.push((await page.goto(base+path)).status());
    await page.goto(base+'/admin');await page.locator('main h1').waitFor();
    const noGlobal=await page.locator('main a[href="/studio/memos"]').count()===0;
    await page.goto(base+'/admin/masters');await page.locator('main h1').waitFor();
    await page.waitForLoadState('networkidle');
    const links=await page.locator('main a').evaluateAll(els=>els.map(x=>x.getAttribute('href')));
    const entrance=links.includes('/admin/masters/classifications')&&links.includes(a+'/masters/tags')&&links.includes(b+'/masters/tags')&&!links.includes('/admin/masters/tags')&&noGlobal;
    const call=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},...(data?{data}:{})});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const name='tag-cutover-'+randomUUID().slice(0,8),group='cutover-'+randomUUID().slice(0,8);
    const tag=await call('POST','/api'+a+'/masters/tags',{name,group,order:0});
    const memo=await call('POST','/api'+a+'/memos',{title:name,body:'private memo',tags:[tag.id]});
    const requests=[];page.on('request',r=>{requests.push(new URL(r.url()).pathname)});
    await page.goto(base+a+'/memos');await page.locator('.memo-list button').filter({hasText:name}).waitFor();
    await page.locator('.memo-list button').filter({hasText:name}).click();
    await page.locator('.memo-editor').waitFor();
    const contains=await page.locator('.memo-editor').innerText();
    const editor=contains.includes(name);
    await page.goto(base+b+'/memos');await page.locator('.memo-grid').waitFor();await page.waitForLoadState('networkidle');
    const isolated=!(await page.locator('main').innerText()).includes(name);
    await page.goto(base+a+'/masters/tags');
    await page.waitForFunction(name=>[...document.querySelectorAll('.master-table tbody input')].some(i=>i.value===name),name);
    const scoped=editor&&isolated&&!requests.some(x=>/^\/api\/admin\/(memos|masters\/tags)(\/|$)/.test(x));
    const anon=await browser.newContext(),p=await anon.newPage();
    for(const path of [a+'/memos',a+'/masters/tags']){await p.goto(base+path);await p.waitForURL(u=>u.pathname==='/login');}
    await anon.close();
    await call('DELETE','/api'+a+'/memos/'+memo.id,{expectedRevision:memo.revision});
    await call('DELETE','/api'+a+'/masters/tags/'+tag.id,{expectedRevision:tag.revision});
    const result={'出力.旧経路廃止':status.every(x=>x===404),'出力.正規入口':entrance,'出力.系列別管理':scoped,'出力.匿名保護':true};
    console.log('CATALOG_UI_OBSERVATIONS '+JSON.stringify(result));return result;
  }finally{await browser.close();}
}
