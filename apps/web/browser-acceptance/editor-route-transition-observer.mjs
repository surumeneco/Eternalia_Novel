import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

// Exercise actual Vue navigation, Nest author writes and disposable PostgreSQL.
// Only the timing of the real entry GET is controlled; no response is mocked.
export async function observeEditorRouteTransition() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({viewport:{width:1280,height:800}});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const stamp='route-transition-'+randomUUID();
    const create=async(kind,parentId,title,body='',details={})=>{
      const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body,details}}});
      assert.equal(r.status(),201,await r.text());return (await r.json()).id;
    };
    const series=await create('series',null,stamp);
    const category=await create('category',series,stamp+'-category');
    const tip=await create('tip',category,stamp+'-tip','親設定の本文');
    const section=await create('tipSection',tip,stamp+'-section','元の項目本文');
    const snapshot=async()=>{
      const r=await author.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);
      const nodes=await r.json();return {parent:nodes.find(n=>n.id===tip),child:nodes.find(n=>n.id===section)};
    };
    const before=await snapshot();
    const page=await author.newPage();
    const root='/admin/series/'+series+'/settings/';
    const parentPath=root+'tips/'+tip+'/edit', childPath=root+'sections/'+section+'/edit';
    const entry='/api/admin/series/'+series+'/editor-entry/tipSection/'+section;
    await page.goto(base+parentPath);
    await page.getByRole('heading',{name:'設定：'+stamp+'-tip',exact:true}).waitFor();
    const mutationRequests=[];
    page.on('request',req=>{
      if(req.method()==='PATCH'&&new URL(req.url()).pathname.startsWith('/api/admin/nodes/'))
        mutationRequests.push({path:new URL(req.url()).pathname,body:req.postDataJSON()?.content?.body});
    });
    let release, reached;
    const hold=new Promise(resolve=>{release=resolve;});
    const intercepted=new Promise(resolve=>{reached=resolve;});
    await page.route(url=>url.pathname===entry,async route=>{reached();await hold;await route.continue();});
    let oldForms;
    try {
      const request=page.waitForRequest(req=>new URL(req.url()).pathname===entry,{timeout:15000});
      // Inline rows no longer navigate. Drive a real SPA route transition to the canonical child URL.
      const click=page.evaluate(path=>document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(path),childPath);
      click.catch(()=>{});
      await page.waitForURL(base+childPath);await request;await intercepted;
      // Flush the reactive DOM for the committed route while the real entry
      // response is still held. No fixed timing sleep or fabricated response.
      await page.evaluate(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
      oldForms=await page.locator('.admin-editor-page .studio-editor > form:visible').count();
      release();await click;
    } finally { release(); }
    await page.getByRole('heading',{name:'設定項目：'+stamp+'-section',exact:true}).waitFor();
    const form=page.locator('.admin-editor-page .studio-editor > form');
    const text='独立して編集した本文';
    await form.locator('textarea[data-field="body"]').fill(text);
    const responsePromise=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname.startsWith('/api/admin/nodes/'));
    await form.getByRole('button',{name:'下書きを保存',exact:true}).click();
    const response=await responsePromise;
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
    const after=await snapshot();
    const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const output={
      '出力.遷移中旧フォーム数':oldForms,
      '出力.保存要求数':mutationRequests.length,
      '出力.保存対象一致':mutationRequests[0]?.path==='/api/admin/nodes/'+section,
      '出力.送信本文':mutationRequests[0]?.body??'',
      '出力.保存HTTP':response.status(),
      '出力.永続本文':after.child?.draft.body??'',
      '出力.親不変':equal(before.parent,after.parent),
      '出力.公開版不変':equal(before.child?.published,after.child?.published),
    };
    console.log('editor transition observed',JSON.stringify(output));
    return output;
  } finally {await browser.close();}
}
