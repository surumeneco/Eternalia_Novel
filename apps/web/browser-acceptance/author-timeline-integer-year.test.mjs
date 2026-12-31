import { adminEditorUrl } from './admin-editor-url.mjs';
/** TL-03: browser checks preserved integer fields, never invents cross-period conversion. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
test('TL-03: author edits integer RelativeYears and negative Event.Year without auto publication',
 {timeout:90_000},async()=>{
 assert.ok(base?.startsWith('http://127.0.0.1:'));
 const browser=await chromium.launch({headless:true});
 try {
  const author=await browser.newContext();
  await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const prefix=fixture.prefix+'-timeline-int';
  async function create(kind,parentId,title,details={}){
   const r=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},
     data:{kind,parentId,content:{title,body:'',details}}});
   assert.equal(r.status(),201,await r.text());
   return(await r.json()).id;
  }
  const list=async()=>(await(await author.request.get(base+'/api/admin/nodes')).json());
  const get=id=>(async()=> (await list()).find(n=>n.id===id))();
  async function publish(id){
   const r=await author.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers:{Origin:base},
     data:{expectedRevision:(await get(id)).revision}});
   assert.equal(r.status(),200,await r.text());
  }
  const baseTitle=(await get(fixture.period)).draft.title;
  const period=await create('periodization',fixture.seriesA,prefix+'-period',{relativeYears:'0'});
  const event=await create('event',period,prefix+'-event',{year:'0'});
  for(const id of [period,event])await publish(id);
  const page=await author.newPage();
  await page.goto(await adminEditorUrl(page, base, period));
  await page.getByRole('heading',{name:prefix+'-period'+'を編集'}).waitFor();
  const offset=page.getByRole('textbox',{name:'年代区分の相対年数（整数・年0・負年を使用可）'});
  await offset.fill('-200');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'-200');
  await page.getByRole('button',{name:'下書きを保存'}).click();
  await page.getByText('下書きを保存しました。').waitFor();
  assert.equal((await get(period)).draft.details.relativeYears,'-200');
  assert.equal((await get(period)).published.value.details.relativeYears,'0');
  await page.reload();
  assert.equal(await offset.inputValue(),'-200');
  const invalid=await author.request.patch(base+'/api/admin/nodes/'+event,{headers:{Origin:base},
   data:{expectedRevision:(await get(event)).revision,
     content:{title:prefix+'-event',body:'',details:{year:'1.5'}}}});
  assert.equal(invalid.status(),400,'fractional years must be rejected at the API');
  assert.equal((await get(event)).draft.details.year,'0');
  await page.goto(await adminEditorUrl(page, base, event));
  await page.getByRole('heading',{name:prefix+'-event'+'を編集'}).waitFor();
  await page.getByRole('textbox',{name:'区分内年',exact:true}).fill('-1');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'-201');
  await page.getByRole('button',{name:'下書きを保存'}).click();
  await page.getByText('下書きを保存しました。').waitFor();
  assert.equal((await get(event)).draft.details.year,'-1');
  assert.equal((await get(event)).published.value.details.year,'0');
  const gridRoot=base+'/admin/series/'+fixture.seriesA+'/timeline';
  async function checkYearCell(title,heading,expected){
   const table=page.locator('main .admin-node-grid');
   const row=table.locator('tbody tr').filter({has:page.getByRole('rowheader',{name:title,exact:true})});
   // SSR and client-side refresh may replace the table. Wait for the
   // published row's server-clock status before observing columns and cells.
   await row.getByRole('cell',{name:'閲覧 可 閲覧可能',exact:true}).waitFor();
   const headings=await table.locator('thead th').allTextContents();
   const index=headings.indexOf(heading);
   assert.ok(index>0,'missing year column '+heading);
   assert.equal(await row.locator('td').nth(index-1).innerText(),expected);
  }
  await page.goto(gridRoot+'/periods');
  await checkYearCell(prefix+'-period',baseTitle+' - 基準年 (区分内年0)','-200');
  await page.goto(gridRoot+'/events');
  await page.locator('main .admin-node-grid tbody tr').filter({has:page.getByRole('rowheader',{name:prefix+'-event',exact:true})}).getByRole('cell',{name:'閲覧 可 閲覧可能',exact:true}).waitFor();
  await page.locator('[data-parent-filter="periodization"]').selectOption(period);
  await checkYearCell(prefix+'-event','区分内年','-1');
  await checkYearCell(prefix+'-event',baseTitle+' - 基準年','-201');
  // Author grid uses drafts without publishing either of the year edits.
  assert.equal((await get(period)).published.value.details.relativeYears,'0');
  assert.equal((await get(event)).published.value.details.year,'0');
  await publish(event);
  const reader=await author.request.get(base+'/api/public/items/'+event);
  assert.equal(reader.status(),200);
  assert.equal((await reader.json()).content.details.year,'-1');
  // Canonical creation accepts descriptions and years without an extra edit or publish.
  const adminRoot=base+'/admin/series/'+fixture.seriesA;
  const newPeriodTitle=prefix+'-ui-period',newEventTitle=prefix+'-ui-event';
  await page.goto(adminRoot+'/create/periodization/'+fixture.seriesA);
  await page.locator('form.create-form input[data-field="title"]').fill(newPeriodTitle);
  await page.locator('.timeline-year-editor input').fill('100');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'100');
  await page.locator('form.create-form textarea').fill('period description');
  await page.getByRole('button',{name:'作成',exact:true}).click();
  await page.getByRole('heading',{name:newPeriodTitle+'を編集',exact:true}).waitFor();
  const uiPeriod=(await list()).find(n=>n.draft.title===newPeriodTitle);
  assert.ok(uiPeriod);assert.equal(uiPeriod.draft.details.relativeYears,'100');
  assert.equal(uiPeriod.draft.body,'period description');assert.equal(uiPeriod.published,null);
  await page.goto(adminRoot+'/create/event/'+uiPeriod.id);
  await page.locator('form.create-form input[data-field="title"]').fill(newEventTitle);
  assert.ok((await page.locator('main .topic-path').innerText()).includes(newPeriodTitle));
  const uiYear=page.locator('.timeline-year-editor input');
  const eventOrder=async()=>page.locator('.studio-editor form').evaluate(form=>
    [...form.querySelectorAll('.timeline-year-editor input, [data-field], .year-information output')].map(el=>el.dataset.field??el.tagName));
  assert.deepEqual(await eventOrder(),['INPUT','title','body','OUTPUT']);
  await uiYear.fill('');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'未配置');
  await uiYear.fill('1.5');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'入力エラー');
  assert.equal(await uiYear.getAttribute('aria-invalid'),'true');
  await page.getByRole('button',{name:'作成',exact:true}).click();
  assert.equal((await list()).some(n=>n.draft.title===newEventTitle),false);
  assert.equal(await uiYear.inputValue(),'1.5');
  await uiYear.fill('0');
  assert.equal(await page.locator('.timeline-year-editor output').innerText(),'100');
  await page.locator('form.create-form textarea').fill('event description');
  await page.getByRole('button',{name:'作成',exact:true}).click();
  await page.getByRole('heading',{name:newEventTitle+'を編集',exact:true}).waitFor();
  assert.deepEqual(await eventOrder(),['INPUT','title','body','OUTPUT']);
  const uiEvent=(await list()).find(n=>n.draft.title===newEventTitle);
  assert.ok(uiEvent);assert.equal(uiEvent.parentId,uiPeriod.id);
  assert.equal(uiEvent.draft.details.year,'0');assert.equal(uiEvent.draft.body,'event description');
  assert.equal(uiEvent.published,null);
  assert.equal((await author.request.get(base+'/api/public/items/'+uiEvent.id)).status(),404);
 }finally{await browser.close()}
});
