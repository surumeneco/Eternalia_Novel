/** AC-90/93: exploratory actual canonical editor actions, not generated CAT tests. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
assert.notEqual(process.env.NODE_ENV,'production');
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
const stamp=fixture.prefix+'-canonical-pub-'+randomUUID().slice(0,8);
async function request(method,path,data){
  const result=await fetch(base+path,{method,headers:{Origin:base,'Content-Type':'application/json',Cookie:'eternalia_author='+fixture.authorToken},...(data===undefined?{}:{body:JSON.stringify(data)})});
  const raw=await result.text();
  assert.ok(result.ok,method+' '+path+' '+result.status+' '+raw);
  return JSON.parse(raw);
}
async function get(id){const n=(await request('GET','/api/admin/nodes')).find(n=>n.id===id);assert.ok(n,id);return n;}
async function create(kind,parentId,details={}){
  const title=stamp+'-'+kind;
  return (await request('POST','/api/admin/nodes',{kind,parentId,content:{title,body:'original:'+title,details}})).id;
}
async function action(id,operation,fields={}){
  return request('POST','/api/admin/nodes/'+id+'/'+operation,{expectedRevision:(await get(id)).revision,...fields});
}
async function reader(id,status,title){
  const res=await fetch(base+'/api/public/items/'+id);
  assert.equal(res.status,status,id);
  if(status===200)assert.equal((await res.json()).content.title,title,id);
}
async function waitStatus(page,caption){
  await page.getByText(caption,{exact:true}).waitFor();
}
test('AC-93: all canonical editor kinds change their own snapshot, visibility and JST start date without touching drafts', {timeout:240000},async()=>{
  let series;
  const browser=await chromium.launch({headless:true});
  try{
    series=await create('series',null);
    const volume=await create('volume',series);
    const part=await create('part',volume);
    const chapter=await create('chapter',part);
    const category=await create('category',series,{presets:'[]'});
    const tip=await create('tip',category);
    const section=await create('tipSection',tip);
    const nounId=randomUUID();
    const language=await create('language',series,{wordClasses:JSON.stringify([{id:nounId,name:'名詞',description:''}])});
    const word=await create('word',language,{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:nounId,definition:'意味',etymologies:[]}])});
    const grammar=await create('grammar',language);
    const period=await create('periodization',series);
    const event=await create('event',period,{year:'12'});
    const root='/admin/series/'+series;
    const items=[
      [series,root+'/edit'],[volume,root+'/stories/volumes/'+volume+'/edit'],
      [part,root+'/stories/parts/'+part+'/edit'],[chapter,root+'/stories/chapters/'+chapter+'/edit'],
      [category,root+'/settings/categories/'+category+'/edit'],[tip,root+'/settings/tips/'+tip+'/edit'],
      [section,root+'/settings/tips/'+tip+'/edit?section='+section],[language,root+'/dictionaries/languages/'+language+'/edit'],
      [word,root+'/dictionaries/words/'+word+'/edit'],[grammar,root+'/dictionaries/grammar/'+grammar+'/edit'],
      [period,root+'/timeline/periods/'+period+'/edit'],[event,root+'/timeline/events/'+event+'/edit'],
    ];
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    for(const [id,path] of items){
      const initial=await get(id);
      await page.goto(base+path);
      const nested=id===section;
      const editor=page.locator(nested?'.section-draft':'.publication-editor');
      await editor.waitFor();
      if(nested)await editor.locator('button:has(.bi-calendar-plus)').click();
      const publish=editor.getByRole('button',{name:'今すぐ公開',exact:!nested});
      const date=editor.locator('input[type="datetime-local"]');
      const dateButton=editor.getByRole('button',{name:'日時を設定',exact:true});
      const visible=editor.getByRole('button',{name:'非公開にする',exact:!nested});
      const hidden=editor.getByRole('button',{name:'今すぐ公開',exact:!nested});
      assert.equal(await date.isEnabled(),true,path);
      if(id===series)assert.ok(await dateButton.isDisabled());else assert.equal(await dateButton.count(),0);
      await reader(id,404);
      await publish.click();
      const dialog=page.locator('dialog[open]');
      await dialog.waitFor();
      assert.ok((await dialog.locator('.dialog-targets').innerText()).includes(initial.draft.title));
      await dialog.getByRole('button',{name:'今すぐ公開',exact:true}).click();
      await waitStatus(page,'公開しました。');
      await reader(id,200,initial.draft.title);
      if(id!==series)await editor.locator('a[href*="/publication?target="]').click();
      const owner=id===series?editor:page.locator('.publication-row').filter({has:page.locator('input[value="'+id+'"]')});
      const saveDate=id===series?dateButton:owner.getByRole('button',{name:/^日時を保存 - .+/});
      const calendar=owner.locator('input[type="datetime-local"]');
      await calendar.fill('2099-02-03T09:15');
      await saveDate.click();
      await waitStatus(page,'公開開始日時を更新しました。');
      assert.equal((await get(id)).publicSince,Date.parse('2099-02-03T00:15:00Z'),path);
      await reader(id,404);
      await calendar.fill('2020-02-03T09:15');
      await saveDate.click();
      await waitStatus(page,'公開開始日時を更新しました。');
      assert.equal((await get(id)).publicSince,Date.parse('2020-02-03T00:15:00Z'),path);
      await reader(id,200,initial.draft.title);
      if(id!==series)await page.goto(base+path);
      if(nested)await editor.locator('button:has(.bi-calendar-plus)').click();
      await visible.click();
      await dialog.getByRole('button',{name:'非公開にする',exact:true}).click();
      await waitStatus(page,'非公開にしました。');
      await hidden.waitFor();
      await reader(id,404);
      if (id===word) {
        const privateApply=editor.getByRole('button',{name:'非公開のまま原稿を反映',exact:true});
        await privateApply.click();
        const privateDialog=page.locator('dialog[open]');
        await privateDialog.getByText(/単語は非公開のまま/).waitFor();
        await privateDialog.getByRole('button',{name:'非公開のまま原稿を反映',exact:true}).click();
        await waitStatus(page,'非公開のまま反映しました。');
        assert.equal((await get(id)).isPublic,false);
        await reader(id,404);
      }
      await hidden.click();
      await dialog.getByRole('button',{name:'今すぐ公開',exact:true}).click();
      await waitStatus(page,'公開しました。');
      await visible.waitFor();
      await reader(id,200,initial.draft.title);
      const after=await get(id);
      assert.deepEqual(after.draft,initial.draft,path+' draft unchanged');
      assert.equal(after.isPublic,true,path);
    }
    await action(category,'visibility',{isPublic:false,publicSince:null});
    await page.goto(base+root+'/settings/tips/'+tip+'/edit');
    await page.locator('.publication-editor').getByRole('button',{name:'非公開にする',exact:true}).waitFor();
    assert.equal((await get(tip)).isPublic,true);
    await reader(tip,404);
    await reader(section,404);
    await ctx.close();
  }finally{
    if(series)try{await action(series,'visibility',{isPublic:false,publicSince:null})}catch(error){console.error('fixture cleanup',error)}
    await browser.close();
  }
});

test('AC-90/93: shared confirmation traps focus and cancel/Escape preserve saved and unsaved drafts; explicit publish uses saved snapshot only', {timeout:90000},async()=>{
  const browser=await chromium.launch({headless:true});
  let series;
  try{
    series=(await request('POST','/api/admin/nodes',{kind:'series',parentId:null,content:{title:stamp+'-dialog-series',body:'',details:{}}})).id;
    const category=await create('category',series,{presets:'[]'});
    const tip=await create('tip',category);
    for(const id of [series,category,tip])await action(id,'publish');
    const initial=await get(tip);
    const savedTitle=stamp+'-saved';
    await request('PATCH','/api/admin/nodes/'+tip,{expectedRevision:initial.revision,content:{...initial.draft,title:savedTitle}});
    const baseline=await get(tip);
    const ctx=await browser.newContext();
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    await page.goto(base+'/admin/series/'+series+'/settings/tips/'+tip+'/edit');
    const title=page.locator('.studio-editor form input[data-field="title"]').first();
    await title.waitFor();
    await title.fill(stamp+'-unsaved');
    const publish=page.locator('.publication-editor').getByRole('button',{name:'今すぐ公開',exact:true});
    for(const dismissal of ['escape','cancel']){
      await publish.click();
      const dialog=page.locator('dialog[open]');
      await dialog.waitFor();
      await page.waitForFunction(()=>document.querySelector('dialog[open]')?.contains(document.activeElement));
      for(const key of ['Tab','Tab','Shift+Tab']){
        await page.keyboard.press(key);
        // Native modal may temporarily focus the browser chrome/body on a Tab boundary;
        // it must never move to an application element outside the modal.
        assert.ok(await page.evaluate(()=>document.activeElement===document.body||document.querySelector('dialog[open]')?.contains(document.activeElement)));
      }
      if(dismissal==='escape')await page.keyboard.press('Escape');
      else await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();
      await dialog.waitFor({state:'hidden'});
      await publish.evaluate(el=>{if(document.activeElement!==el)throw Error('focus not restored')});
      assert.equal(await title.inputValue(),stamp+'-unsaved');
      assert.deepEqual(await get(tip),baseline);
      await reader(tip,200,initial.draft.title);
    }
    await publish.click();
    await page.locator('dialog[open]').getByRole('button',{name:'今すぐ公開',exact:true}).click();
    await waitStatus(page,'公開内容を更新しました。');
    await reader(tip,200,savedTitle);
    assert.equal(await title.inputValue(),stamp+'-unsaved');
    assert.deepEqual((await get(tip)).draft,baseline.draft);
    await ctx.close();
  }finally{
    if(series)try{await action(series,'visibility',{isPublic:false,publicSince:null})}catch(error){console.error('fixture cleanup',error)}
    await browser.close();
  }
});

test('AC-94: canonical publication batch updates across story, dictionary and timeline preserve schedules and series scope', {timeout:150000},async()=>{
  const browser=await chromium.launch({headless:true});
  const prefix=stamp+'-batch';
  const roots=[];
  const make=async(kind,parentId,suffix,details={})=>
    (await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:'',details}})).id;
  const past=Date.parse('2020-02-03T00:15:00Z');
  const future=Date.parse('2099-02-03T00:15:00Z');
  try{
    const series=await make('series',null,'series');
    roots.push(series);
    await action(series,'publish');
    const volume=await make('volume',series,'volume');
    const part=await make('part',volume,'part');
    const chapter1=await make('chapter',part,'chapter-past');
    const chapter2=await make('chapter',part,'chapter-future');
    const chapter3=await make('chapter',part,'chapter-no-snapshot');
    const language=await make('language',series,'language',{characters:'[]',wordClasses:'[]'});
    const word=await make('word',language,'word',{meanings:'[]'});
    const grammar=await make('grammar',language,'grammar');
    const period=await make('periodization',series,'period');
    const event1=await make('event',period,'event-past',{year:'1'});
    const event2=await make('event',period,'event-future',{year:'2'});
    const foreignSeries=await make('series',null,'foreign-series');
    roots.push(foreignSeries);
    const foreignLanguage=await make('language',foreignSeries,'foreign-language',{characters:'[]',wordClasses:'[]'});
    const foreignWord=await make('word',foreignLanguage,'foreign-word',{meanings:'[]'});
    for(const id of [volume,part,chapter1,chapter2,language,word,grammar,period,event1,event2,foreignSeries,foreignLanguage,foreignWord])await action(id,'publish');
    for(const id of [chapter1,word,event1])await action(id,'visibility',{isPublic:true,publicSince:past});
    for(const id of [chapter2,grammar,event2])await action(id,'visibility',{isPublic:true,publicSince:future});
    const foreignBefore=await get(foreignWord);
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    await page.goto(base+'/admin/series/'+series+'/publication');
    await page.locator('.publication-row input[value="'+chapter1+'"]').waitFor();
    assert.equal(await page.getByLabel('シリーズを選択').count(),0);
    const check=id=>page.locator('.publication-row input[type="checkbox"][value="'+id+'"]');
    const batch=async(kind,count)=>{
      const result=kind==='原稿を公開'?'公開内容を更新しました。':kind==='選択項目を非公開にする'?'非公開にしました。':'公開しました。';
      await page.locator('.batch-toolbar').getByRole('button',{name:kind,exact:true}).click();
      await page.locator('dialog[open]').getByRole('button',{name:kind,exact:true}).click();
      if(kind==='選択項目を非公開にする')await page.getByText(count+'件：'+result,{exact:true}).waitFor();
      else {
        const futureResult=kind==='原稿を公開'?'公開予定の原稿を更新しました。':'公開を予約しました。';
        const summary=page.getByRole('status').filter({hasText:'1件：'+result});
        await summary.filter({hasText:'1件：'+futureResult}).waitFor();
      }
    };
    for(const [section,first,second] of [['stories',chapter1,chapter2],['dictionaries',word,grammar],['timeline',event1,event2]]){
      await page.getByLabel('領域').selectOption(section);
      await check(first).waitFor();
      await check(second).waitFor();
      assert.equal(await check(foreignWord).count(),0);
      const initialFirst=await get(first);
      const initialSecond=await get(second);
      await reader(first,200,initialFirst.draft.title);
      await reader(second,404);
      // Hide/show modifies only the chosen rows, not draft or start dates.
      await check(first).check();
      await check(second).check();
      await batch('選択項目を非公開にする',2);
      await reader(first,404);
      await reader(second,404);
      assert.equal((await get(first)).publicSince,past);
      assert.equal((await get(second)).publicSince,future);
      await check(first).check();
      await check(second).check();
      await batch('公開に戻す',2);
      await reader(first,200,initialFirst.draft.title);
      await reader(second,404);
      assert.deepEqual((await get(first)).draft,initialFirst.draft);
      assert.deepEqual((await get(second)).draft,initialSecond.draft);
      assert.equal((await get(second)).publicSince,future);
      // A saved draft change remains private until the explicit batch snapshot.
      for(const [id,initial] of [[first,initialFirst],[second,initialSecond]]){
        const current=await get(id);
        await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:current.revision,content:{...current.draft,title:initial.draft.title+'-updated'}});
      }
      await reader(first,200,initialFirst.draft.title);
      await page.getByRole('button',{name:'再読込',exact:true}).click();
      await page.getByRole('heading',{name:initialFirst.draft.title+'-updated',exact:true}).waitFor();
      await check(first).check();
      await check(second).check();
      await batch('原稿を公開',2);
      await reader(first,200,initialFirst.draft.title+'-updated');
      await reader(second,404);
      assert.equal((await get(second)).publicSince,future);
      assert.equal((await get(second)).published.value.title,initialSecond.draft.title+'-updated');
    }
    // A selected unpublished node cannot be made visible just by the visibility batch.
    await page.getByLabel('領域').selectOption('stories');
    await check(chapter1).check();
    await check(chapter3).check();
    await page.locator('.batch-toolbar').getByRole('button',{name:'公開に戻す',exact:true}).click();
    await page.locator('dialog[open]').getByRole('button',{name:'公開に戻す',exact:true}).click();
    await page.getByText('1件：公開設定を維持しました。',{exact:true}).waitFor();
    await page.getByRole('alert').filter({hasText:prefix+'-chapter-no-snapshot'}).waitFor();
    assert.equal((await get(chapter3)).published,null);
    await reader(chapter3,404);
    assert.deepEqual(await get(foreignWord),foreignBefore);
    await reader(foreignWord,200,foreignBefore.draft.title);
    await ctx.close();
  }finally{
    for(const id of roots)try{await action(id,'visibility',{isPublic:false,publicSince:null})}catch(error){console.error('fixture cleanup',error)}
    await browser.close();
  }
});

test('W09: first schedule, partial input, leave cancellation and re-publication stay private until the confirmed JST date', {timeout:60000},async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const series=await create('series',null);
    const category=await create('category',series);
    const tip=await create('tip',category);
    for(const id of [series,category])await action(id,'publish');
    const root=base+'/admin/series/'+series;
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(6500);
    const dialog=page.locator('dialog[open]');
    const confirm=dialog.locator('button.dialog-confirm');
    const editor=page.locator('.publication-editor');
    const writes=[];
    page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/nodes/'+tip+'/')) writes.push(r.postDataJSON());});
    await page.goto(root+'/settings/tips/'+tip+'/edit');
    const date=editor.locator('input[type=datetime-local]');
    await date.fill('2099-02-03T09:15:12');
    const publish=editor.getByRole('button',{name:'公開予約',exact:true});
    await publish.click();
    assert.match(await dialog.innerText(),/2099-02-03 09:15:12/);
    await confirm.click();
    await waitStatus(page,'公開を予約しました。');
    const first=await get(tip);
    assert.equal(first.publicSince,Date.parse('2099-02-03T00:15:12Z'));
    assert.equal(first.revision,2);
    assert.deepEqual(first.published.value,first.draft);
    await reader(tip,404);
    const incomplete=async input=>{
      const text=input.locator('xpath=ancestor::span[contains(@class,"jst-field")]').locator('input[type=text]');
      await text.fill('2099-02-03 09:');
      assert.equal(await text.getAttribute('aria-invalid'),'true');
      assert.equal(await text.inputValue(),'2099-02-03 09:');
      assert.equal(await input.inputValue(),'');
    };
    await incomplete(date);
    assert.equal(await editor.getByRole('button',{name:'日時を設定',exact:true}).count(),0);
    await editor.getByText('公開開始日時の形式を確認してください。',{exact:true}).waitFor();
    assert.ok(await editor.getByRole('button',{name:'今すぐ公開',exact:true}).isDisabled());
    assert.equal(await dialog.count(),0);
    assert.equal(writes.length,1);
    await date.fill('2099-02-03T09:15:12');
    await page.goto(root+'/publication');
    const row=page.locator('.publication-row').filter({has:page.locator('input[value="'+tip+'"]')});
    await row.locator('.publication-date summary').click();
    const input=row.locator('input[type=datetime-local]');
    await incomplete(input);
    assert.ok(await row.getByRole('button',{name:/^日時を保存 - .+/}).isDisabled());
    await row.getByText('公開開始日時の形式を確認してください。',{exact:true}).waitFor();
    await row.locator('input[type=checkbox]').check();
    await page.getByRole('button',{name:'選択行の日時を保存',exact:true}).click();
    assert.match(await dialog.innerText(),/形式を確認/);
    assert.doesNotMatch(await dialog.innerText(),/サーバー現在時刻/);
    await confirm.click();
    assert.equal(writes.length,1);
    assert.deepEqual(await get(tip),first);
    await reader(tip,404);
    const next='2099-02-04T03:21';
    await input.fill(next);
    await row.locator('.publication-summary a').click();
    await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();
    assert.equal(await input.inputValue(),next);
    await row.getByRole('button',{name:/^非公開にする - .+/}).click();
    await confirm.click();
    await waitStatus(page,'非公開にしました。');
    assert.equal((await get(tip)).publicSince,first.publicSince);
    assert.equal(await input.inputValue(),next);
    await row.getByRole('button',{name:/^公開に戻す - .+/}).click();
    assert.ok((await dialog.innerText()).includes(next.replace('T',' ')+':00'));
    await confirm.click();
    await waitStatus(page,'公開を予約しました。');
    const saved=await get(tip);
    assert.equal(saved.publicSince,Date.parse('2099-02-03T18:21:00Z'));
    assert.equal(saved.revision,4);
    assert.deepEqual(writes.map(w=>w.publicSince),[first.publicSince,first.publicSince,saved.publicSince]);
    await reader(tip,404);
  } finally {await browser.close();}
});

test('W09: an incomplete first date with no native input event cannot turn into immediate publication', {timeout:40000},async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const series=await create('series',null);
    const ctx=await browser.newContext({locale:'ja-JP'});
    await action(series,"publish");
    const category=await create("category",series);
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    await page.goto(base+'/admin/series/'+series+'/publication');
    const row=page.locator('.publication-row').filter({has:page.locator('input[value="'+category+'"]')});
    await row.locator('.publication-date summary').click();
    const field=row.locator('input[type=datetime-local]');
    await field.press('ArrowUp');
    assert.equal(await field.evaluate(el=>el.validity.badInput),true);
    await row.getByRole('button',{name:/^原稿を公開 - .+/}).click();
    assert.equal(await page.locator('dialog[open]').count(),0);
    await row.getByRole('alert').filter({hasText:'形式を確認'}).waitFor();
    assert.equal((await get(category)).published,null);
    await reader(category,404);
    await field.fill('2099-05-06T01:02');
    await row.getByRole('button',{name:/^原稿を公開 - .+/}).click();
    await page.locator('dialog[open] button.dialog-confirm').click();
    await waitStatus(page,'公開を予約しました。');
    assert.equal((await get(category)).publicSince,Date.parse('2099-05-05T16:02:00Z'));
    await reader(category,404);
  } finally {await browser.close();}
});

test('W09: a newer chapter saved between publish and readback is not overwritten by autosave', {timeout:40000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const chapter=await create('chapter',fixture.part);
    const path='/api/admin/nodes/'+chapter;
    const ctx=await browser.newContext({locale:'ja-JP'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+chapter+'/edit');
    const publish=page.locator('.publication-editor').getByRole('button',{name:'今すぐ公開',exact:true});
    await publish.waitFor();
    let external, patches=0;
    page.on('request',r=>{if(r.method()==='PATCH'&&r.url()===base+path)patches++;});
    await page.route('**/api/admin/editor-context?**',async route=>{
      const saved=await get(chapter);
      assert.equal(saved.revision,2);
      await request('PATCH',path,{expectedRevision:saved.revision,
        content:{...saved.draft,body:'別画面の本文',pages:['別画面の本文']}});
      external=await get(chapter);
      await route.continue();
    },{times:1});
    await publish.click();
    await page.locator('dialog[open] .dialog-confirm').click();
    await page.getByText('更新の送信後に最新の状態を取得できませんでした。再読込して内容を確認してください。',{exact:true}).waitFor();
    // Wait past the scheduled 1500 ms chapter save and observe requests as well as the DB.
    await page.waitForTimeout(2200);
    assert.equal(patches,0);
    assert.equal(external.revision,3);
    assert.deepEqual(await get(chapter),external);
    assert.notEqual(external.published.value.body,external.draft.body);
  } finally {await browser.close();}
});

test('W09: a reservation that expires before commit must not become an immediate publication', async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const chapter=await create('chapter',fixture.part);
    const ctx=await browser.newContext({locale:'ja-JP'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    // Only the initial server time sample is old. The actual publish and readback use the live server.
    let sampled=0;
    await page.route('**/api/admin/editor-context?**',async route=>{
      const response=await route.fetch();
      sampled=Number(response.headers()['x-eternalia-server-time']);
      await route.fulfill({response,headers:{...response.headers(),'x-eternalia-server-time':String(sampled-600000)}});
    },{times:1});
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+chapter+'/edit');
    const editor=page.locator('.publication-editor');
    await editor.waitFor();
    assert.ok(sampled>0);
    const value=new Date(sampled-60000+9*3600000).toISOString().slice(0,16);
    await editor.locator('input[type=datetime-local]').fill(value);
    await editor.getByRole('button',{name:'公開予約',exact:true}).click();
    const rejected=page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/'+chapter+'/publish'));
    await page.locator('dialog[open] .dialog-confirm').click();
    assert.equal((await rejected).status(),400);
    assert.equal((await get(chapter)).published,null);
    await reader(chapter,404);
  } finally {await browser.close();}
});

test('W09: normalized chapter titles do not cause a repeating autosave', async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const chapter=await create('chapter',fixture.part);
    const path=base+'/api/admin/nodes/'+chapter;
    const ctx=await browser.newContext();
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+chapter+'/edit');
    let writes=0;
    page.on('request',r=>{if(r.method()==='PATCH'&&r.url()===path)writes++;});
    const title=page.locator('.studio-editor form input[data-field="title"]').first();
    const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&r.url()===path,{timeout:8000});
    await title.fill('　改題 ');
    assert.ok((await saved).ok());
    await page.waitForTimeout(2200);
    const node=await get(chapter);
    assert.equal(node.draft.title,'改題');
    assert.equal(await title.inputValue(),'　改題 ');
    await title.fill('もう一度変更');
    await page.locator('.chapter-autosave p').filter({hasText:'自動保存しています'}).waitFor({timeout:2000});
    await title.fill(' 改題　');
    await page.waitForTimeout(1800);
    assert.doesNotMatch(await page.locator('.chapter-autosave').innerText(),/自動保存しています/);
    assert.equal(writes,1);
    assert.equal(node.revision,2);
  } finally {await browser.close();}
});

test('C18/21/22: explicit future date returns to the caller and never publishes partial text',async()=>{
  const browser=await chromium.launch();
  try {
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();page.setDefaultTimeout(9000);
    const id=await create('chapter',fixture.part), path='/admin/series/'+fixture.seriesA+'/stories/chapters';
    await page.goto(base+path);
    await page.locator('[data-editor="'+id+'"]').click();
    const panel=page.locator('.publication-editor');
    const field=panel.locator('.jst-field input[type=text]');
    const reserve=panel.getByRole('button',{name:'公開予約',exact:true});
    const now=panel.getByRole('button',{name:'今すぐ公開',exact:true});
    await field.waitFor();
    assert.equal(await panel.getByText('日時を設定',{exact:true}).count(),0);
    for(const v of ['','2028-','2028-02-31 23:59:00','2000-03-18 00:00:00']){
      await field.fill(v);
      assert.ok(await reserve.isDisabled(),v);
      if(v)assert.ok(await now.isDisabled(),v);
    }
    assert.equal((await get(id)).published,null);
    await field.fill('2099-02-03 09:15:21');
    assert.ok(await reserve.isEnabled());
    await reserve.click();
    const dialog=page.locator('dialog[open]');
    assert.match(await dialog.innerText(),/2099-02-03 09:15:21/);
    await dialog.locator('.dialog-confirm').click();
    await page.waitForURL(u=>u.pathname===path);
    const item=await get(id);
    assert.equal(item.publicSince,Date.parse('2099-02-03T00:15:21Z'));
    await reader(id,404);
    await page.locator('[data-editor="'+id+'"]').click();
    await field.fill('2099-02-04 10:00:00');
    await panel.getByRole('button',{name:'日付をリセット'}).click();
    assert.equal(await field.inputValue(),'2099-02-03 09:15:21');
    assert.equal((await get(id)).publicSince,item.publicSince);
    const rejected=await ctx.request.post(base+'/api/admin/nodes/'+id+'/publish',{headers:{Origin:base},
      data:{expectedRevision:item.revision,publicSince:Date.now()-60000,reservation:true}});
    assert.equal(rejected.status(),400);
    assert.equal((await get(id)).revision,item.revision);
  } finally {await browser.close();}
});

test('UI review 02/21: reopening a first or next scheduled draft shows one timestamp and one primary publication action',async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({timezoneId:'America/Los_Angeles'});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    const series=await create('series',null),volume=await create('volume',series),part=await create('part',volume),
      chapter=await create('chapter',part),category=await create('category',series),tip=await create('tip',category);
    for(const id of [series,volume,part,category,tip])await action(id,'publish');
    const root=base+'/admin/series/'+series;
    await page.goto(root+'/edit');
    const panel=page.locator('.publication-editor');
    await panel.waitFor();
    assert.ok(await panel.getByRole('button',{name:'日時を設定'}).evaluate(b=>b.classList.contains('action-primary')));
    const at='2091-12-01 14:21:00';
    for(const [id,path,caption] of [[chapter,'/stories/chapters/','初回予約'],[tip,'/settings/tips/','次稿予約']]){
      await action(id,'publish',{publicSince:Date.parse('2091-12-01T14:21:00+09:00')});
      await page.goto(root+path+id+'/edit');
      await panel.locator('.scheduled-edition').waitFor();
      const content=await panel.innerText();
      assert.equal(content.split(at).length-1,1,content);
      assert.ok(content.includes(caption+' '+at));
      if(id===tip)assert.match(content,/前回の公開日時[：:]/);
      const immediate=panel.getByRole('button',{name:'今すぐ公開',exact:true});
      const reserve=panel.getByRole('button',{name:'公開予約',exact:true});
      assert.ok(await immediate.isEnabled()&&await reserve.isEnabled());
      const marked=()=>panel.locator('.publication-actions .action-primary').allTextContents();
      assert.deepEqual(await marked(),['公開予約']);
      const input=panel.locator('input[type=datetime-local]');
      await input.fill('');
      assert.deepEqual(await marked(),['今すぐ公開']);
      assert.ok(await reserve.isDisabled()&&await immediate.isEnabled());
      await input.fill('2001-12-01T14:21');
      assert.deepEqual(await marked(),['今すぐ公開']);
      assert.ok(await reserve.isDisabled()&&await immediate.isDisabled());
      await panel.locator('.reset-date').click();
      assert.deepEqual(await marked(),['公開予約']);
    }
  }finally{await browser.close();}
});

test('UI review 06/12: cancel new setting restores its caller and focus, retaining management switches and discard guards',async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({viewport:{width:320,height:780}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(6000);
    const root=base+'/admin/series/'+fixture.seriesA;
    const destination=root+'/create/tip/'+fixture.category;
    const cancel=page.locator('.create-form').getByRole('button',{name:'キャンセル',exact:true});
    for(const source of ['/settings/categories/'+fixture.category+'/edit','/settings/tips/'+fixture.tip+'/edit']){
      const from=root+source+'?source=edit';
      await page.goto(from);
      const link=page.locator('.add-category-tip');
      await link.click();
      await page.waitForURL(destination);
      await cancel.click();
      await page.waitForURL(from);
      await page.locator('.add-category-tip:focus').waitFor();
      await link.click();
      await page.locator('.create-form [data-field=title]').fill('移動前の確認');
      const navigation=page.locator('.kind-navigation');
      assert.match(await navigation.locator('[aria-current=page]').innerText(),/設定/);
      await navigation.getByRole('link',{name:'カテゴリ',exact:true}).click();
      await page.locator('dialog[open]').getByRole('button',{name:'キャンセル'}).click();
      assert.equal(await page.locator('.create-form [data-field=title]').inputValue(),'移動前の確認');
      await cancel.click();
      await page.locator('dialog[open]').getByRole('button',{name:'破棄'}).click();
      await page.waitForURL(from);
      await navigation.locator('[aria-current=page]').waitFor();
    }
    // A query entered before hydration would disappear when the client refreshes the grid.
    const list=root+'/settings/tips';
    const ssr=await ctx.request.get(list);
    assert.equal(ssr.status(),200);
    assert.deepEqual(await page.evaluate(html=>{
      const doc=new DOMParser().parseFromString(html,'text/html');
      return [doc.querySelector('.grid-filters input[type=search]')?.matches(':disabled'),
        doc.querySelector('.grid-filters .advanced-filters')?.inert];
    },await ssr.text()),[true,true]);
    // The second return must still reach the original, filtered grid.
    await page.goto(list);
    await page.locator('.admin-node-grid[data-ready="true"]').waitFor();
    const search=page.locator('.grid-filters input[type=search]');
    const edit=page.locator('[data-editor="'+fixture.tip+'"]');
    await page.locator('.advanced-filters summary').click();
    await page.locator('.advanced-filters[open]').waitFor();
    await search.fill('visible-setting');
    assert.equal(await search.inputValue(),'visible-setting');
    await edit.click();
    await page.locator('.add-category-tip').click();
    await cancel.click();
    await page.locator('.add-category-tip:focus').waitFor();
    await page.getByRole('link',{name:'戻る',exact:true}).click();
    await page.waitForURL(root+'/settings/tips');
    await page.locator('[data-editor="'+fixture.tip+'"]:focus').waitFor();
    assert.equal(await search.inputValue(),'visible-setting');
    assert.equal(await page.locator('.advanced-filters[open]').count(),1);
    await page.goto(destination);
    await cancel.click();
    await page.waitForURL(root+'/settings/tips');
    await page.goto(root+'/dictionaries/words/'+fixture.word+'/edit');
    const layout=await page.locator('.studio-editor').evaluate(el=>{
      const style=getComputedStyle(el);
      return [style.paddingLeft,style.paddingRight,document.documentElement.scrollWidth<=innerWidth+1];
    });
    assert.deepEqual(layout,['4px','4px',true]);
  }finally{await browser.close();}
});
