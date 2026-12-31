import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

async function fixture(t) {
  const app=await openFixture();
  t.after(()=>app.browser.close());
  const page=await app.author.newPage();
  page.setDefaultTimeout(7000);
  const series=await app.create('series',null,'管理の検証');
  const visit=async(path,width=1440)=>{
    await page.setViewportSize({width,height:760});
    await page.goto(app.base+'/admin/series/'+series+path);
    await app.ready(page);
  };
  return {...app,series,visit,page};
}

test('publication identifies same-name rows, hidden targets, date actions and batch confirmation',async t=>{
  const {page,create,series,visit,publish}=await fixture(t);
  const category=await create('category',series,'登場人物'), tip=await create('tip',category,'千尋');
  const first=await create('tipSection',tip,'略歴','初稿'),second=await create('tipSection',tip,'略歴','別稿');
  for(const id of [series,category,tip,first,second])await publish(id);
  await visit('/publication',320);
  const rows=page.locator('.publication-row').filter({hasText:'略歴'});
  await rows.first().waitFor();
  assert.equal(await rows.count(),2);
  for(const selector of ['a','.batch-check input','.publication-date summary','.publication-date input[type=text]','.publication-date input[type=datetime-local]','.publication-date button','.publication-actions button']){
    const names=await rows.locator(selector).evaluateAll(items=>items.map(el=>el.getAttribute('aria-label')));
    assert.ok(names.length>=2 && names.every(label=>label?.includes('千尋')&&label.includes('略歴')),selector);
    assert.equal(new Set(names).size,names.length,selector);
  }
  for(const id of [first,second]) {
    const row=page.locator('[data-publication="'+id+'"]');
    assert.equal(await row.locator('a').getAttribute('href'),'/admin/series/'+series+'/settings/tips/'+tip+'/edit?section='+id);
    await row.locator('.batch-check input').check();
  }
  const batch=page.locator('.batch-toolbar');
  await batch.getByRole('button',{name:'公開に戻す',exact:true}).waitFor();
  const apply=batch.getByRole('button',{name:'原稿を公開',exact:true});
  await apply.click();
  const dialog=page.locator('dialog[open]');
  const details=await dialog.locator('li').allTextContents();
  assert.equal(new Set(details).size,2);
  assert.ok(details.every(line=>line.includes('千尋')&&line.includes('略歴')&&line.includes('保存済み')));
  await page.keyboard.press('Escape');
  await page.locator('.publication-filters input[type=search]').fill('該当なし');
  await page.getByRole('button',{name:'非表示の選択を解除'}).waitFor();
  assert.equal(await page.locator('.hidden-selection .bi-chevron-right').count(),4);
  assert.equal(await apply.isDisabled(),true);
  await page.getByRole('button',{name:'条件を解除',exact:true}).click();
  assert.equal(await rows.locator('input:checked').count(),2);
  assert.doesNotMatch(await page.locator('main').innerText(),/公開版|先に日時を入力/);
});

test('publication distinguishes an empty series, current visibility and reader access',async t=>{
  const {page,create,series,visit,publish}=await fixture(t);
  await visit('/publication',320);
  await page.getByText('公開を管理できる項目はまだありません。').waitFor();
  const category=await create('category',series,'非公開の親'), tip=await create('tip',category,'公開済みの子');
  await publish(tip);
  const reload=page.getByRole('button',{name:'再読込',exact:true});
  assert.ok(Math.abs((await reload.boundingBox()).y-(await page.locator('main h1').boundingBox()).y)<65);
  await reload.click();
  const row=page.locator('[data-publication="'+tip+'"]');
  await row.waitFor();
  const own=page.getByRole('combobox',{name:'公開状態',exact:true});
  const readable=page.getByRole('combobox',{name:'閲覧可否',exact:true});
  await own.selectOption('public');
  assert.equal(await page.locator('.publication-row').count(),1);
  await readable.selectOption('visible');
  assert.equal(await page.locator('.publication-row').count(),0);
  await readable.selectOption('hidden');
  await row.waitFor();
  for(const width of [320,990,1440,1920]){
    await page.setViewportSize({width,height:760});
    const measures=await row.evaluate(el=>({
      padding:['.site-content','.stone-panel'].map(s=>parseFloat(getComputedStyle(document.querySelector(s)).paddingLeft)),
      labels:Array.from(el.querySelectorAll('.publication-own,.publication-effective-status'), cell=>getComputedStyle(cell,'::before').content),
      overflow:document.documentElement.scrollWidth>innerWidth,
    }));
    assert.equal(measures.padding[0],8);
    assert.ok(measures.padding[1]<=11.21);
    assert.ok(measures.labels.every(content=>!/(公開状態|閲覧)/.test(content)));
    assert.equal(measures.overflow,false);
  }
  await own.selectOption('unpublished');
  assert.equal(await page.locator('[data-publication="'+category+'"]').count(),1);
  assert.equal(await row.count(),0);
});

test('management search names its target and keeps status headers available to assistive technology',async t=>{
  const {page,create,series,visit}=await fixture(t);
  const vol=await create('volume',series,'編A'), part=await create('part',vol,'同じ部');
  for(const body of ['a','b'])await create('chapter',part,'同題',body);
  await visit('/stories/chapters',1920);
  await page.locator('.admin-node-grid tbody tr').first().waitFor();
  await page.getByRole('searchbox',{name:'章名を検索',exact:true}).waitFor();
  const table=page.locator('.admin-node-grid');
  for(const label of ['公開状態','閲覧']){
    const col=table.getByRole('columnheader',{name:label,exact:true});
    assert.equal(await col.locator('.visually-hidden').count(),1);
  }
  const labels=await table.locator('a[data-editor]').evaluateAll(links=>links.map(link=>link.getAttribute('aria-label')));
  assert.equal(new Set(labels).size,2);
  assert.ok(labels.every(label=>label.includes('編A')&&label.includes('同じ部')));
});
