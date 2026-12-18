import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

test('A-IA02/03 and A-DS07: series management context, long titles and authorization', {timeout:90000}, async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const author=await browser.newContext({locale:'ja-JP'});
    await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const title='context-'+randomUUID()+'-'+'長い名称'.repeat(16)+'X'.repeat(35);
    const created=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind:'series',parentId:null,content:{title,body:'',details:{}}}});
    assert.equal(created.status(),201,await created.text());
    const id=(await created.json()).id;
    const root='/admin/series/'+id;
    const page=await author.newPage();
    await page.goto(base+root);
    const heading=page.locator('main .page-title h1');
    await heading.filter({hasText:title}).waitFor();
    assert.equal(await heading.innerText(),title);
    const crumbs=page.locator('main .topic-path');
    assert.deepEqual(await crumbs.locator('a').evaluateAll(a=>a.map(n=>n.getAttribute('href'))),['/','/admin','/admin/series']);
    assert.equal(await crumbs.locator('[aria-current="page"]').innerText(),title);
    assert.equal(await crumbs.locator('li:last-child a').count(),0);
    const edit=page.locator('main .page-title a[href="'+root+'/edit"]');
    assert.equal(await edit.count(),1);
    for(const width of [320,390,1280]) {
      await page.setViewportSize({width,height:844});
      const sizes=await page.evaluate(()=>({client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,heading:document.querySelector('main .page-title h1')?.getBoundingClientRect().width}));
      assert.ok(sizes.scroll<=sizes.client+2,JSON.stringify({width,...sizes}));
      assert.ok(sizes.heading>0);
      assert.equal(await heading.innerText(),title);
    }
    await edit.click();
    await page.waitForURL(url=>url.pathname===root+'/edit');
    await page.goto(base+'/admin/series/00000000-0000-0000-0000-000000000000');
    await page.locator('main [role="alert"]').waitFor();
    assert.equal(await page.locator('main .admin-areas').count(),0);
    assert.equal(await page.locator('main .page-title a[href$="/edit"]').count(),0);
    assert.ok(!(await page.locator('main').innerText()).includes(title));
    const anonymous=await browser.newContext({locale:'ja-JP'});
    const reader=await anonymous.newPage();
    await reader.goto(base+'/series/'+fixture.seriesA);
    await reader.locator('main .page-title h1').waitFor();
    assert.equal(await reader.locator('main .page-title h1').innerText(),fixture.prefix+'-world-A');
    assert.equal(await reader.locator('main .page-title a[href^="/admin"]').count(),0);
    await reader.goto(base+root);
    await reader.waitForURL(url=>url.pathname==='/login');
    assert.ok(!(await reader.locator('body').innerText()).includes(title));
    await anonymous.close();await author.close();
  } finally {await browser.close();}
});
