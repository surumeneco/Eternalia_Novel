import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';

test('C05: author scope changes readers and search without exposing private content or memos', {timeout:95000},async()=>{
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const anon=await browser.newContext();
    const prefix='private-'+randomUUID();
    async function create(kind,parentId,details={}){
      const res=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title:prefix+kind,body:'text-'+kind,details}}});
      assert.ok(res.ok(),await res.text());return (await res.json()).id;
    }
    const s=await create('series',null),cat=await create('category',s,{presets:'[]'}),tip=await create('tip',cat);
    const vol=await create('volume',s),part=await create('part',vol),ch=await create('chapter',part);
    const section=await create('tipSection',tip);
    const noun={id:randomUUID(),name:'noun',description:''};
    const lang=await create('language',s,{characters:'[]',wordClasses:JSON.stringify([noun])});
    const grammar=await create('grammar',lang);
    const word=await create('word',lang,{meanings:JSON.stringify([
      {id:randomUUID(),partOfSpeechId:noun.id,definition:'unpublished word',etymologies:[]}
    ])});
    const period=await create('periodization',s,{relativeYears:'0'}),event=await create('event',period,{year:'20'});
    const memo=await ctx.request.post(base+'/api/admin/series/'+s+'/memos',{headers:{Origin:base},data:{title:prefix+'memo',body:'memo-secret',tags:[]}});
    assert.ok(memo.ok(),await memo.text());
    for(const path of ['/series','/recent','/series/'+s+'/tree','/items/'+ch,'/items/'+event+'/path','/series/'+s+'/screen/detail/'+tip,
      '/series/'+s+'/chapters/'+ch+'/navigation']){
      const url=base+'/api/admin/reader'+path;
      assert.equal((await anon.request.get(url)).status(),401);
      const response=await ctx.request.get(url);
      assert.equal(response.status(),200,await response.text());
      assert.match(response.headers()['cache-control'],/no-store/);
      const body=await response.text();
      assert.ok(body.includes(prefix),path);
      assert.doesNotMatch(body,/memo-secret|"presets"|"draft"|"revision"/);
      if(path.endsWith('/tree')){
        const items=JSON.parse(body);
        for(const id of [s,cat,tip,section,vol,part,ch,lang,word,grammar,period,event]){
          const item=items.find(item=>item.id===id);
          assert.equal(item?.authorStatus,'unpublished',id);
          assert.equal(item.publicSince,null,'draft times are not publication dates');
          assert.equal(item.publishedAt,null);
          assert.ok(Number.isFinite(item.draftUpdatedAt));
        }
      }
      if(path.endsWith('/navigation'))assert.doesNotMatch(body,/text-chapter|unpublished word|text-tipSection/);
      const normal=await ctx.request.get(base+'/api/public'+path);
      assert.ok(!(await normal.text()).includes(prefix));
    }
    const page=await ctx.newPage(); page.setDefaultTimeout(13000);
    await page.goto(base+'/series');
    const toggle=page.locator('.author-reader-switch input');
    await toggle.waitFor();
    assert.ok(!await toggle.isChecked());
    const seriesLink=page.locator('main a[href="/series/'+s+'"]');
    assert.equal(await seriesLink.count(),0);
    await toggle.check();await seriesLink.first().waitFor();
    await seriesLink.first().click();
    await page.locator('main a[href="/series/'+s+'/settings"]').first().waitFor();
    await page.locator('main a[href="/series/'+s+'/settings"]').first().click();
    await page.locator('main').getByText(prefix+'category',{exact:true}).first().waitFor();
    const card=page.locator('.reader-record').filter({hasText:prefix+'category'});
    assert.equal(await card.locator('a').count(),1,'a draft-only category has no public latest links');
    await card.getByText('表示対象の設定数：1',{exact:true}).click();
    await page.waitForURL(base+'/series/'+s+'/settings/'+cat);
    const timeline='/series/'+s+'/timeline';
    await page.locator('header a[href="'+timeline+'"]').click();
    const eventLink=page.locator('.timeline-comparison a[href$="/events/'+event+'"]');
    await eventLink.click();
    const detail=page.locator('main .timeline-modal:modal');
    await detail.getByRole('heading',{name:prefix+'event',exact:true}).waitFor();
    assert.equal(await detail.locator('.recent-public-start').count(),0);
    assert.equal(await detail.locator('.recent-public-update time').count(),1);
    assert.equal(await detail.locator('.publication-status').innerText(),'未公開');
    assert.equal(await detail.locator('.author-edit-link').getAttribute('href'),'/admin/series/'+s+'/timeline/events/'+event+'/edit');
    await page.keyboard.press('Escape');
    await detail.waitFor({state:'hidden'});
    await toggle.uncheck();await page.locator('main [role=alert]').waitFor();
    assert.ok(!(await page.locator('main').innerText()).includes(prefix));
    await page.goto(base+'/search?series='+s);
    await toggle.check();
    await page.locator('main').getByText(prefix+'series',{exact:true}).first().waitFor();
    // Search uses a composite key. Check the cache during the switch itself,
    // before Nuxt's next render or a public response can discard the old rows.
    await page.locator('main .search-result').getByText(prefix+'tip',{exact:true}).first().waitFor();
    const cached=await toggle.evaluate((input,tipId)=>{
      const data=document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$nuxt.payload.data;
      const hasTip=()=>Object.values(data).some(rows=>Array.isArray(rows)&&rows.some(item=>item?.id===tipId));
      const before=hasTip();
      input.click();
      return [before,hasTip()];
    },tip);
    assert.deepEqual(cached,[true,false],'turning off private results clears the search cache immediately');
    await page.locator('main [role=alert]').first().waitFor();
    assert.ok(!(await page.locator('main').innerText()).includes(prefix));
    await toggle.check();
    await page.locator('main').getByText(prefix+'series',{exact:true}).first().waitFor();
    // Losing the session during navigation must also clear a previously loaded private
    // page, without relying on the next tab-focus event.
    const revoked=await ctx.newPage();
    await revoked.goto(base+'/series');
    const revokedToggle=revoked.locator('.author-reader-switch input');
    await revokedToggle.check();
    const secret=revoked.locator('main a[href="/series/'+s+'"]').first();
    await secret.waitFor();
    await ctx.clearCookies();
    await secret.click();
    await revokedToggle.waitFor({state:'detached'});
    await revoked.waitForURL(base+'/series');
    assert.ok(!(await revoked.locator('body').innerText()).includes(prefix));
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await toggle.waitFor({state:'detached'});
    await page.waitForURL(base+'/search');
    assert.ok(!(await page.locator('body').innerText()).includes(prefix));
    const visitor=await anon.newPage();await visitor.goto(base+'/series');
    assert.equal(await visitor.locator('.author-reader-switch').count(),0);
  }finally{await browser.close();}
});

test('C05/26: changing reader scope keeps the chapter preview, losing authorization clears it', {timeout:60000},async()=>{
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:1440,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const title='draft-'+randomUUID(), body='private-'+randomUUID();
    const res=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{
      kind:'chapter',parentId:fixture.part,content:{title,body,details:{}}}});
    assert.equal(res.status(),201,await res.text());
    const {id}=await res.json();
    const page=await ctx.newPage();
    page.setDefaultTimeout(9000);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+id+'/preview');
    const text=page.locator('main').getByText(body,{exact:true}).first();
    await text.waitFor();
    const toggle=page.locator('.author-reader-switch input');
    assert.equal(await page.locator('main .page-title .bi-arrow-return-left').count(),1);
    assert.equal(await page.locator('.chapter-contents .bi-list-ul').count(),1);
    await toggle.check();
    await toggle.uncheck();
    assert.ok(await text.isVisible(),'switching back to public reading must preserve preview');
    await ctx.clearCookies();
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await toggle.waitFor({state:'detached'});
    await text.waitFor({state:'hidden'});
    assert.ok(!(await page.locator('body').innerText()).includes(title));
  }finally{await browser.close();}
});

test('C05: keyboard access and visible state of the author switch in the narrow navigation', {timeout:45000},async()=>{
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(7000);
    await page.goto(base+'/series');
    const nav=page.locator('#global-navigation');
    const menu=page.locator('.nav-toggle');
    const toggle=nav.getByRole('switch',{name:'未公開・非公開も表示'});
    await menu.click();
    await nav.locator('a[href="/admin"]').focus();
    await page.keyboard.press('Tab');
    assert.ok(await toggle.evaluate(el=>el===document.activeElement));
    assert.equal(await toggle.isChecked(),false);
    const dimensions=await toggle.boundingBox();
    assert.ok(dimensions.width>=44&&dimensions.width>dimensions.height);
    await page.keyboard.press('Tab');
    assert.ok(await nav.locator('[data-author-logout]').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert.ok(await toggle.evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.activeElement===document.querySelector('.nav-toggle'));
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    await menu.click();
    assert.ok(await toggle.isChecked());
    await toggle.press('Space');
    await menu.click();
    assert.equal(await toggle.isChecked(),false);
  }finally{await browser.close();}
});
