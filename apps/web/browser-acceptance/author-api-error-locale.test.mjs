import { adminEditorUrl } from './admin-editor-url.mjs';
import { selectUiLanguage } from './ui-language.mjs';
/** AC-59: real author conflict must be expressed in the selected UI language. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;

test('ERROR-01/02/04: stale revision in Studio is English or Japanese without losing draft input',
 {timeout:90_000},async()=>{
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext();
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage();
    await page.goto(await adminEditorUrl(page, base, fixture.tip));
    const title=fixture.prefix+'-visible-setting';
    await page.getByRole('heading',{name:title+'を編集'}).waitFor();
    await selectUiLanguage(page, 'en');
    await page.locator('html[lang=\"en\"]').waitFor();
    const input=page.getByRole('textbox',{name:'Setting name'});
    await input.fill(title+'-unsaved-local');

    const nodes=await(await context.request.get(base+'/api/admin/nodes')).json();
    const previous=nodes.find(n=>n.id===fixture.tip);
    assert.ok(previous);
    const concurrent=await context.request.patch(base+'/api/admin/nodes/'+fixture.tip,{
      headers:{Origin:base},data:{expectedRevision:previous.revision,content:previous.draft},
    });
    assert.equal(concurrent.status(),200,await concurrent.text());

    await page.getByRole('button',{name:'Save draft'}).click();
    await page.getByRole('alert').getByText('Another edit has changed this item.',{exact:false}).waitFor();
    assert.equal(await input.inputValue(),title+'-unsaved-local');

    await selectUiLanguage(page, 'ja');
    await page.locator('button.locale-switch:not(:disabled)').waitFor();
    await page.getByRole('button',{name:'下書きを保存'}).click();
    const review=page.locator('dialog.eternalia-dialog[open]');
    assert.ok((await review.innerText()).includes(title+'-unsaved-local'));
    await review.getByRole('button',{name:'入力を保持して戻る'}).click();
    await page.getByRole('alert').getByText('他の編集により更新されています。',{exact:false}).waitFor();
    assert.equal(await page.getByRole('textbox',{name:'設定名'}).inputValue(),title+'-unsaved-local');
    const latest=await(await context.request.get(base+'/api/admin/nodes')).json();
    const node=latest.find(n=>n.id===fixture.tip);
    assert.equal(node.revision,previous.revision+1,'failed attempts must not mutate server draft');
    await context.close();
  }finally{await browser.close()}
});

test('A-ED07: rejected individual input is associated with its field, retained and never sent',
 {timeout:90_000},async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({viewport:{width:390,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const getEvent=async()=>(await(await context.request.get(base+'/api/admin/nodes')).json()).find(n=>n.id===fixture.event);
    const initial=await getEvent();assert.ok(initial?.published);
    const root='/admin/series/'+fixture.seriesA;
    for(const locale of ['ja','en']) for(const create of [true,false]){
      const page=await context.newPage(),writes=[];
      page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(req.method()))writes.push(req.method()+' '+req.url());});
      try {
        await page.goto(base+(create?root+'/create/event/'+fixture.period:root+'/timeline/events/'+fixture.event+'/edit'));
        const form=page.locator(create?'form.create-form':'.studio-editor > form');await form.waitFor();
        await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        if(await page.locator('html').getAttribute('lang')!==locale)await selectUiLanguage(page,locale);
        const title=form.locator('input[required][data-field="title"]'),year=form.locator('.timeline-year-editor input'),body=form.locator('textarea').first(),submit=form.locator('button[type="submit"]');
        const assertError=async(field,text)=>{
          await field.evaluate(el=>{if(el.getAttribute('aria-invalid')!=='true')throw Error('invalid state not exposed');});
          const id=await field.getAttribute('aria-describedby');assert.ok(id);
          const error=page.locator('[id='+JSON.stringify(id)+']');await error.waitFor();assert.ok((await error.innerText()).includes(text));
          assert.equal(await field.evaluate(el=>document.activeElement===el),true);
        };
        await body.fill('Retained local input');await year.fill('0');await title.fill('   ');await submit.click();
        await assertError(title,locale==='ja'?'出来事名':'Event name');
        assert.equal(await title.inputValue(),'   ');assert.equal(await body.inputValue(),'Retained local input');assert.equal(await year.inputValue(),'0');
        await title.fill('Corrected local title');assert.equal(await title.getAttribute('aria-invalid'),null);
        await year.fill('1.5');await submit.click();await assertError(year,locale==='ja'?'整数':'integer');
        assert.equal(await year.inputValue(),'1.5');assert.equal(await title.inputValue(),'Corrected local title');
        await year.fill('-2');assert.equal(await year.getAttribute('aria-invalid'),null);
        if(!create){
          const date=page.locator('.publication-editor .jst-field input[type="text"]');
          await date.fill('1960-01-01 00:00:00');
          const actions=page.locator('.publication-editor .publication-actions');
          const immediate=actions.getByRole('button',{name:locale==='ja'?'今すぐ公開':'Publish now',exact:true});
          const reservation=actions.getByRole('button',{name:locale==='ja'?'公開予約':'Schedule publication',exact:true});
          assert.ok(await immediate.isDisabled() && await reservation.isDisabled());
          assert.equal(await actions.locator('.action-primary').count(),1);
          assert.ok(await immediate.evaluate(button=>button.classList.contains('action-primary')));
          await assertError(date,locale==='ja'?'公開開始日時':'publication start date');
          assert.equal(await date.inputValue(),'1960-01-01 00:00:00');assert.equal(await body.inputValue(),'Retained local input');
          await date.fill('2027-01-01 00:00:00');assert.equal(await date.getAttribute('aria-invalid'),null);
        }
        assert.deepEqual(writes,[],locale+' '+create);
      }finally{await page.close();}
    }
    assert.deepEqual(await getEvent(),initial,'rejected editor input must not change server state');
    await context.close();
  }finally{await browser.close();}
});

test('W09 N29: label, length, order and duplicate errors stay distinct without losing input',async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext();
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'},
      {name:'eternalia-ui-language',value:'en',url:base}]);
    const path='/series/'+fixture.seriesA+'/masters/tags';
    const url=base+'/api/admin'+path;
    const send=async (data)=>ctx.request.post(url,{headers:{Origin:base},data:{group:'tip',...data}});
    const name=fixture.prefix+'-test-error-label';
    const page=await ctx.newPage();
    await page.goto(base+'/admin'+path);
    await page.getByRole('button',{name:/New entry$/}).click();
    const field=page.getByLabel('New name',{exact:true});
    const order=page.getByLabel('New order',{exact:true});
    const saveNew=page.getByRole('row').filter({has:field}).getByRole('button',{name:'Save',exact:true});
    await field.fill(name);
    await page.getByLabel('New tag purpose').selectOption('tip');
    await order.fill('-1');
    const rejected=page.waitForResponse(r=>r.url()===url&&r.status()===400);
    await saveNew.click();
    assert.equal((await (await rejected).json()).code,'invalid-master-order');
    await page.getByText('Enter a nonnegative whole number for the display order.').waitFor();
    assert.equal(await field.inputValue(),name);
    assert.equal(await order.inputValue(),'-1');
    const invalid=[['   ','master-name-required']];
    for(const [label,code] of invalid){
      const rejection=await send({name:label,order:0});
      assert.equal(rejection.status(),400);
      assert.equal((await rejection.json()).code,code);
    }
    assert.equal((await send({name:'a'.repeat(101)+name,order:1000001})).status(),201);
    const result=await send({name,order:0});
    assert.equal(result.status(),201);
    await order.fill('1');
    const group=page.getByLabel('New tag purpose',{exact:true});
    await group.selectOption('tip');
    const conflict=page.waitForResponse(r=>r.url()===url&&r.request().method()==='POST');
    await saveNew.click();
    const response=await conflict;
    assert.equal(response.status(),409);
    assert.equal((await response.json()).code,'duplicate-tag-name');
    await page.getByText('A tag with this name and purpose already exists in this series.').waitFor();
    assert.equal(await group.inputValue(),'tip');
    assert.equal(await field.inputValue(),name);
    assert.equal((await (await ctx.request.get(url)).json()).filter(row=>row.name===name).length,1);
    for(const [presets,code] of [[[ {title:' ',body:''} ],'preset-title-required']]){
      const invalid=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{
        kind:'category',parentId:fixture.seriesA,content:{title:name,details:{presets:JSON.stringify(presets)}}}});
      assert.equal(invalid.status(),400);
      assert.equal((await invalid.json()).code,code);
    }
  }finally{await browser.close();}
});
