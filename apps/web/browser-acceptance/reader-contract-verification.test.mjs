import assert from 'node:assert/strict';
import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {openFixture} from '../tests/generated/reader-contract-driver.mjs';
test('A-RD13: published language POS names and descriptions, draft separation and explicit publication',{timeout:90000},async()=>{
 const {base,browser,anon,create,publish,get,request}=await openFixture();
 try{
  const p='reader-pos-'+randomUUID().slice(0,8),series=await create('series',null,p);
  const classes=[{id:randomUUID(),name:'動詞',description:'動作を表す'},{id:randomUUID(),name:'名詞',description:'物事を表す'}];
  const lang=await create('language',series,p+'-language','',{characters:'[]',wordClasses:JSON.stringify(classes)});
  await publish(series);await publish(lang);
  const page=await anon.newPage(),url=base+'/series/'+series+'/dictionaries/'+lang+'/details';
  const check=async expected=>{await page.goto(url);const rows=page.locator('main .language-classes > div');await rows.first().waitFor();assert.deepEqual(await rows.evaluateAll(els=>els.map(el=>[el.querySelector('dt').textContent,el.querySelector('dd').textContent])),expected.map(x=>[x.name,x.description]));};
  await check(classes);
  const updated=[{...classes[0],name:'新動詞',description:'新しい説明'},classes[1]],before=await get(lang);
  await request('PATCH','/api/admin/nodes/'+lang,{expectedRevision:before.revision,content:{...before.draft,details:{...before.draft.details,wordClasses:JSON.stringify(updated)}}});
  await check(classes);await publish(lang);await check(updated);
 }finally{await browser.close();}
});
test('A-RD09: area management targets are scoped and absent from anonymous reader',{timeout:90000},async()=>{
 const {base,f,browser,anon,author,ready}=await openFixture();
 try{
  const p=await author.newPage(),a=await anon.newPage();
  for(const area of ['stories','settings','dictionaries','timeline']){
    const path='/series/'+f.seriesA+'/'+area,target='/admin/series/'+f.seriesA+'/'+area;
    await p.goto(base+path);await ready(p);await p.locator('#global-navigation button[data-author-logout]').waitFor();
    const link=p.locator('main .author-edit-link');await link.waitFor();assert.equal(await link.getAttribute('href'),target);
    await a.goto(base+path);await ready(a);assert.equal(await a.locator('main .author-edit-link').count(),0);
  }
 }finally{await browser.close();}
});
test('A-RD01: home and series list failures hide stale content and retry published series',{timeout:90000},async()=>{
 const {base,f,browser,anon,ready}=await openFixture();
 try{
  for(const path of ['/','/series']){
    const page=await anon.newPage();await page.goto(base+path);await ready(page);
    const link=page.locator('main a[href="/series/'+f.seriesA+'"]').first();await link.waitFor();
    const pattern='**/api/public/series';await page.route(pattern,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"unavailable"}'}));
    const failed=page.waitForResponse(r=>r.url().endsWith('/api/public/series')&&r.status()===503);
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await failed;
    const alert=page.locator('main [role="alert"]').filter({hasText:'公開シリーズを取得できませんでした。'});await alert.waitFor();
    assert.equal(await page.locator('main ul.reader-list a[href="/series/'+f.seriesA+'"]').count(),0);
    await page.unroute(pattern);await alert.getByRole('button',{name:'再試行',exact:true}).click();
    await page.locator('main ul.reader-list a[href="/series/'+f.seriesA+'"]').first().waitFor();assert.equal(await alert.count(),0);
    await page.close();
  }
 }finally{await browser.close();}
});
