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
    assert.equal(await p.locator('main .author-edit-link').count(),0);
    await p.locator('#global-navigation a[href="/admin"]').click();
    await p.locator('main a[href="/admin/series"]').click();
    await p.locator('main a[href="/admin/series/'+f.seriesA+'"]').first().click();
    await p.locator('main .admin-areas a[href="'+target+'"]').waitFor();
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

test('W09 N22/N24: category filters survive detail, back and reload while optional name search excludes prose', {timeout:45000},async()=>{
  const {base,browser,anon,create,publish,ready,tag}=await openFixture();
  try{
    const series=await create('series',null,'Filters '+randomUUID());
    const cat=await create('category',series,'Fixed category');
    const label='海と空',tags={tagIds:JSON.stringify([(await tag(series,label)).id])};
    const a=await create('tip',cat,'Sea A','plain',tags);
    const b=await create('tip',cat,'B','Sea',tags);
    const c=await create('tip',cat,'Sea C','plain');
    const section=await create('tipSection',b,'Sea','text');
    for(const id of [series,cat,a,b,c,section])await publish(id);
    const page=await anon.newPage();
    const url=base+'/series/'+series+'/settings/'+cat;
    await page.goto(url+'?source=index');await ready(page);
    const main=page.locator('main');
    const q=main.getByLabel('設定を検索',{exact:true});
    const names=main.getByRole('checkbox',{name:'設定名のみ検索'});
    const tagsInput=main.getByRole('combobox',{name:'タグ',exact:true});
    const sort=main.getByRole('combobox',{name:'並び順',exact:true});
    const titles=main.locator('.domain-list .card-link-title');
    assert.deepEqual(await sort.locator('option').evaluateAll(opts=>opts.map(o=>o.value)),['title','title-desc']);
    await q.fill('Sea');
    assert.deepEqual(await titles.allTextContents(),['B','Sea A','Sea C']);
    assert.equal(await names.count(),1);
    await names.check();
    await sort.selectOption('title-desc');
    assert.deepEqual(await titles.allTextContents(),['Sea C','Sea A']);
    await tagsInput.selectOption(label);
    await page.waitForURL(u=>u.searchParams.get('tag')===label&&u.searchParams.get('sort')==='title-desc'&&u.searchParams.get('field')==='name');
    const filtered=page.url();
    assert.deepEqual(await titles.allTextContents(),['Sea A']);
    await titles.first().click();await page.waitForURL(u=>u.pathname.endsWith('/'+a));
    // Nuxt updates history before it finishes swapping the page. Observe both
    // rendered screens so the outgoing page cannot satisfy the back checks.
    await main.getByRole('heading',{level:1,name:'Sea A',exact:true}).waitFor();
    await page.goBack();await page.waitForURL(filtered);
    for(const reload of [false,true]){
      if(reload){await page.reload();await ready(page);}
      await q.waitFor();
      await titles.first().waitFor();
      assert.equal(await names.isChecked(),true);
      assert.equal(await q.inputValue(),'Sea');
      assert.equal(await tagsInput.inputValue(),label);
      assert.equal(await sort.inputValue(),'title-desc');
      assert.deepEqual(await titles.allTextContents(),['Sea A']);
    }
    await main.getByRole('button',{name:'条件を解除'}).click();
    await page.waitForURL(url+'?source=index');
    assert.equal(await titles.count(),3);
    await q.fill('Fixed category');
    assert.equal(await titles.count(),0);
    await page.goto(url+'?tag=unavailable');
    await ready(page);
    assert.equal(await tagsInput.locator('option:checked').innerText(),'選択したタグは現在利用できません');
    assert.equal(await titles.count(),0);
    await tagsInput.selectOption('');
    await page.waitForURL(url);
    assert.equal(await titles.count(),3);
  }finally{await browser.close();}
});

test('W09 N24: a tag finds public settings across categories without reading other documents', {timeout:45000},async()=>{
  const {base,browser,anon,create,publish,tag,ready}=await openFixture();
  try{
    const series=await create('series',null,'Across '+randomUUID());
    const [x,y,z]=[await create('category',series,'East'),await create('category',series,'West'),await create('category',series,'Hidden')];
    const label='地理',tagId=(await tag(series,label)).id,tags={tagIds:JSON.stringify([tagId])};
    const a=await create('tip',x,'A','secret prose',tags),b=await create('tip',y,'B','more text',tags);
    const c=await create('tip',y,'C'),hidden=await create('tip',z,'not visible','',tags);
    await create('tip',x,'unpublished','',tags);
    for(const id of [series,x,y,a,b,c,hidden])await publish(id);
    const page=await anon.newPage();
    const url=base+'/series/'+series+'/settings';
    await page.goto(url);await ready(page);
    const main=page.locator('main');
    const cross=main.getByRole('link',{name:'カテゴリを横断して設定を探す'});
    assert.equal(await cross.count(),1);
    const response=page.waitForResponse(r=>r.url().endsWith('/screen/setting-tags/'+series));
    await cross.click();
    const options=await (await response).json();
    assert.deepEqual(options.map(n=>n.id).sort(),[series,x,y,a,b,c].sort());
    for(const n of options){
      assert.deepEqual(Object.keys(n.content).sort(),['details','title']);
      assert.ok(Object.keys(n.content.details).every(key=>n.kind==='tip'&&key==='tags'));
    }
    assert.equal(JSON.stringify(options).includes(tagId),false);
    const select=main.getByRole('combobox',{name:'タグ',exact:true});
    await select.selectOption(label);
    await page.waitForURL(u=>u.searchParams.get('tag')===label&&u.searchParams.get('scope')==='tips');
    const titles=main.locator('.domain-list .card-link-title');
    assert.deepEqual(await titles.allTextContents(),['A','B']);
    assert.match(await main.locator('.domain-list').innerText(),/East/);
    assert.match(await main.locator('.domain-list').innerText(),/West/);
    await page.reload();await ready(page);
    assert.equal(await select.inputValue(),label);
    assert.deepEqual(await titles.allTextContents(),['A','B']);
    await titles.last().click();await page.waitForURL(url+'/'+y+'/'+b);
    await page.goBack();await select.waitFor();
    assert.equal(await select.inputValue(),label);
    await main.getByRole('link',{name:'カテゴリ一覧に戻る'}).click();
    await page.waitForURL(url);
    await main.locator('[data-public-setting-count]').first().waitFor();
    assert.deepEqual(await titles.allTextContents(),['East','West']);
  }finally{await browser.close();}
});
