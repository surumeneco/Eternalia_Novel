import test from 'node:test';
import assert from 'node:assert/strict';
import {observeMaster,observePublication} from './row-buffer-driver.mjs';
test('A-MT01/02: saving a master row preserves other unsaved inputs', {timeout:90000}, async()=>{
  const result=await observeMaster();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});
test('A-PB05: saving a schedule preserves another unsaved schedule', {timeout:90000}, async()=>{
  const result=await observePublication();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});

import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
async function authorScenario(fn) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const base=process.env.HTTP_BASE_URL;
  assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({locale:'ja-JP'});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await context.newPage(); page.setDefaultTimeout(10000);
    const request=async(method,path,data)=>{
      const r=await context.request.fetch(base+path,{method,headers:{Origin:base},...(data===undefined?{}:{data})});
      assert.ok(r.ok(),`${method} ${path}: ${r.status()}`); return r.json();
    };
    async function reload(path, trigger) {
      const result=page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='GET');
      await trigger(); assert.ok((await result).ok());
      await page.getByRole('button',{name:'再読込',exact:true,disabled:false}).waitFor();
    }
    async function confirm() { await page.locator('dialog[open] .dialog-confirm').click(); }
    await fn({fixture,base,page,request,reload,confirm});
  } finally {await browser.close();}
}

test('master: create, delete, reload, concurrent revision and typing during save retain unsaved data', {timeout:90000}, async()=>{
  await authorScenario(async ({fixture,base,page,request,reload,confirm})=>{
    const path='/api/admin/series/'+fixture.seriesA+'/masters/tags', scope='buffer-'+randomUUID();
    const a=await request('POST',path,{group:'tip',name:'A',order:0});
    const b=await request('POST',path,{group:'memo',name:'B',order:1});
    const read=async id=>(await request('GET',path)).find(x=>x.id===id);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/masters/tags');
    async function row(id) {
      const entry=page.locator('[data-master="'+id+'"]');
      await entry.locator('.master-toggle').click();
      return entry;
    }
    const rb=await row(b.id);const nameB=rb.getByLabel('名称',{exact:true});await nameB.fill('未保存B');
    await page.getByRole('button',{name:/新規入力$/}).click();
    await page.getByLabel('新規タグ用途').selectOption('tip');
    await page.getByLabel('新規名称',{exact:true}).fill('C');
    await reload(path,()=>page.getByRole('button',{name:'保存',exact:true}).click());
    assert.equal(await nameB.inputValue(),'未保存B');
    const rc=await row((await request('GET',path)).find(x=>x.name==='C').id);
    await reload(path,async()=>{await rc.getByRole('button',{name:/削除$/}).click();await confirm();});
    assert.equal(await nameB.inputValue(),'未保存B');
    assert.equal((await read(b.id)).name,'B');
    await request('PATCH',path+'/'+b.id,{...b,name:'外部変更B',expectedRevision:b.revision});
    await reload(path,()=>page.getByRole('button',{name:'再読込',exact:true}).click());
    assert.equal(await nameB.inputValue(),'未保存B');
    assert.ok(await rb.getByRole('button',{name:/^.+ - .+ - 保存$/}).isDisabled());
    await rb.getByRole('button',{name:/^.+ - .+ - 未保存入力を破棄$/}).click();await confirm();
    await page.waitForFunction(el=>el.value==='外部変更B',await nameB.elementHandle());
    const ra=await row(a.id),nameA=ra.getByLabel('名称',{exact:true}); await nameA.fill('送信A');
    let release; const hold=new Promise(resolve=>{release=resolve;});
    let received; const started=new Promise(resolve=>{received=resolve;});
    await page.route('**'+path+'/'+a.id,async route=>{if(route.request().method()==='PATCH'){received();await hold;}await route.continue();});
    const readback=page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='GET');
    await ra.getByRole('button',{name:/^.+ - .+ - 保存$/}).click();
    try {
      await started;
      await ra.getByRole('status').filter({hasText:'保存中'}).waitFor();
      assert.ok(await rb.getByRole('button',{name:/ - 保存$/}).isEnabled());
      await nameA.fill('送信後入力A');
    }finally {release();}
    assert.ok((await readback).ok());
    await page.getByRole('button',{name:'再読込',exact:true,disabled:false}).waitFor();
    assert.equal(await nameA.inputValue(),'送信後入力A'); assert.equal((await read(a.id)).name,'送信A');
    await reload(path,()=>ra.getByRole('button',{name:/^.+ - .+ - 保存$/}).click());
    assert.equal((await read(a.id)).name,'送信後入力A');
  });
});

test('publication: reload after external revision retains unsaved date and prevents stale overwrite', {timeout:90000}, async()=>{
  await authorScenario(async({fixture,base,page,request,reload,confirm})=>{
    const path='/api/admin/nodes', publicationPath='/api/admin/series/'+fixture.seriesA+'/publication', title='buffer-'+randomUUID();
    const created=await request('POST',path,{kind:'chapter',parentId:fixture.part,content:{title,body:'公開稿',details:{},pages:['公開稿']}});
    const read=async()=>(await request('GET',path)).find(n=>n.id===created.id);
    await request('POST',path+'/'+created.id+'/publish',{expectedRevision:(await read()).revision});
    const before=await read();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/publication');
    await page.getByLabel('領域').selectOption('stories');
    const row=page.locator('.publication-row').filter({has:page.getByRole('heading',{name:title,exact:true})});
    await row.locator('.publication-date summary').click();
    const date=row.locator('input[type="datetime-local"]');await date.fill('2032-03-04T21:30');
    const remote=Date.parse('2033-04-05T06:00:00Z');
    await request('POST',path+'/'+created.id+'/visibility',{expectedRevision:before.revision,isPublic:before.isPublic,publicSince:remote});
    await reload(publicationPath,()=>page.getByRole('button',{name:'再読込',exact:true}).click());
    assert.equal(await date.inputValue(),'2032-03-04T21:30');
    assert.ok(await row.getByRole('button',{name:/^日時を保存 - .+/}).isDisabled());
    assert.equal((await read()).publicSince,remote);
    await row.getByRole('button',{name:/^未保存入力を破棄 - .+/}).click();await confirm();
    await page.waitForFunction(el=>el.value==='2033-04-05T15:00',await date.elementHandle());
    assert.equal((await read()).publicSince,remote);
    await date.fill('2034-05-06T10:00');
    await reload(publicationPath,()=>row.getByRole('button',{name:/^日時を保存 - .+/}).click());
    assert.equal((await read()).publicSince,Date.parse('2034-05-06T01:00:00Z'));
  });
});

test('A-MT03: cancelled navigation retains existing and new master inputs; discard leaves without saving', {timeout:90000}, async()=>{
  await authorScenario(async({base,page,request,reload,confirm})=>{
    const api='/api/admin/masters/classifications', kind='leave-'+randomUUID();
    const saved=await request('POST',api,{kind,name:'保存名',value:'値',order:0});
    const path='/admin/masters/classifications';
    await page.goto(base+path);
    await page.locator('tr[data-master="'+saved.id+'"] .master-toggle').click();
    const kinds=page.getByLabel('区分種別',{exact:true});await kinds.first().waitFor();
    const index=await kinds.evaluateAll((els,k)=>els.findIndex(el=>el.value===k),kind);assert.ok(index>=0);
    const row=kinds.nth(index).locator('xpath=ancestor::tr'),name=row.getByLabel('名称',{exact:true});
    await page.getByRole('button',{name:/新規入力$/}).click();
    const newKind=page.getByLabel('新規区分種別',{exact:true}),newName=page.getByLabel('新規名称',{exact:true});
    const link=page.locator('header a[href="/admin"]').first();
    const dialog=page.locator('dialog[open]');
    await name.fill('未保存名');await newKind.fill(kind+'-new');await newName.fill('新規の未保存名');
    await reload(api,()=>page.getByRole('button',{name:'再読込',exact:true}).click());
    assert.equal(await name.inputValue(),'未保存名');assert.equal(await newName.inputValue(),'新規の未保存名');
    await link.click();await dialog.getByRole('button',{name:'編集を続ける',exact:true}).click();
    await dialog.waitFor({state:'hidden'});assert.equal(new URL(page.url()).pathname,path);
    assert.equal(await name.inputValue(),'未保存名');assert.equal(await newName.inputValue(),'新規の未保存名');
    await link.click();await dialog.getByRole('button',{name:'変更を破棄して移動',exact:true}).click();await page.waitForURL(base+'/admin');
    const rows=await request('GET',api);assert.deepEqual(rows.find(x=>x.id===saved.id),saved);assert.ok(!rows.some(x=>x.kind===kind+'-new'));
    await page.goto(base+path);await page.getByRole('button',{name:/新規入力$/}).click();await newKind.fill(kind+'-saved');await newName.fill('登録済');
    await reload(api,()=>page.getByRole('button',{name:'保存',exact:true}).click());
    await page.getByRole('button',{name:/新規入力$/}).click();
    assert.equal(await newName.inputValue(),'');assert.equal(await newKind.inputValue(),kind+'-saved');
    await link.click();await page.waitForURL(base+'/admin');assert.equal(await dialog.count(),0);
  });
});

test('A-MT04: deletion confirmation identifies persisted target and leaves unrelated edits intact', {timeout:90000}, async()=>{
  await authorScenario(async({base,page,request,reload,confirm})=>{
    const api='/api/admin/masters/classifications', kind='delete-'+randomUUID();
    const a=await request('POST',api,{kind:kind+'-a',name:'保存区分A',value:'値A',order:0});
    const b=await request('POST',api,{kind:kind+'-b',name:'保存区分B',value:'値B',order:1});
    await page.goto(base+'/admin/masters/classifications');
    async function findRow(k){
      const row=page.locator('tr[data-master="'+(k===a.kind?a:b).id+'"]');
      const toggle=row.locator('.master-toggle');
      if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
      return row;
    }
    const ra=await findRow(a.kind),rb=await findRow(b.kind);
    await ra.getByLabel('名称',{exact:true}).fill('未保存A');await rb.getByLabel('名称',{exact:true}).fill('未保存B');
    const dialog=page.locator('dialog[open]');
    await ra.getByRole('button',{name:a.kind+' - '+a.name+' - 削除',exact:true}).click();
    assert.match(await dialog.innerText(),/区分「保存区分A」/);assert.match(await dialog.innerText(),/値A/);assert.doesNotMatch(await dialog.innerText(),/タグ/);
    await reload(api,confirm);
    const saved=await request('GET',api);assert.ok(!saved.some(x=>x.id===a.id));assert.deepEqual(saved.find(x=>x.id===b.id),b);
    assert.equal(await (await findRow(b.kind)).getByLabel('名称',{exact:true}).inputValue(),'未保存B');
  });
});

test('A-MT02: classification additions, conflicts and typing during save preserve all dirty row fields', {timeout:120000}, async()=>{
  await authorScenario(async({base,page,request,reload,confirm})=>{
    const api='/api/admin/masters/classifications', kind='div-buffer-'+randomUUID();
    const a=await request('POST',api,{kind:kind+'-A',name:'A',value:'A-value',order:10});
    const b=await request('POST',api,{kind:kind+'-B',name:'B',value:'B-value',order:20});
    const read=async id=>(await request('GET',api)).find(x=>x.id===id);
    await page.goto(base+'/admin/masters/classifications');
    const row=async k=>{
      const entry=(await request('GET',api)).find(x=>x.kind===k);
      assert.ok(entry,'missing classification '+k);
      const tr=page.locator('tr[data-master="'+entry.id+'"]');
      const toggle=tr.locator('.master-toggle');
      if(await toggle.getAttribute('aria-expanded')==='false')await toggle.click();
      return tr;
    };
    const edit=async (r,name,value,order)=>{
      await r.getByLabel('名称',{exact:true}).fill(name);
      await r.getByLabel('値',{exact:true}).fill(value);
      await r.getByLabel('表示順',{exact:true}).fill(String(order));
    };
    const values=async r=>Promise.all(['名称','値','表示順'].map(label=>r.getByLabel(label,{exact:true}).inputValue()));
    const rb=()=>row(b.kind), ra=()=>row(a.kind);
    const unsaved=['未保存B','未保存値B','23'];
    await edit(await rb(),unsaved[0],unsaved[1],unsaved[2]);
    await page.getByRole('button',{name:/新規入力$/}).click();
    await page.getByLabel('新規区分種別',{exact:true}).fill(kind+'-C');
    await page.getByLabel('新規名称',{exact:true}).fill('C');
    await page.getByLabel('新規区分値',{exact:true}).fill('C-value');
    await page.getByLabel('新規表示順',{exact:true}).fill('30');
    await reload(api,()=>page.getByRole('button',{name:'保存',exact:true}).click());
    assert.deepEqual(await values(await rb()),unsaved);
    assert.deepEqual(await read(b.id),b);
    const c=(await request('GET',api)).find(x=>x.kind===kind+'-C');
    assert.ok(c);assert.deepEqual([c.name,c.value,c.order],['C','C-value',30]);
    await reload(api,async()=>{await (await row(c.kind)).getByRole('button',{name:c.kind+' - '+c.name+' - 削除',exact:true}).click();await confirm();});
    assert.equal(await read(c.id),undefined);
    assert.deepEqual(await values(await rb()),unsaved);
    assert.deepEqual(await read(b.id),b);
    const remote=await request('PATCH',api+'/'+b.id,{kind:b.kind,name:'外部B',value:'外部値B',order:24,expectedRevision:b.revision});
    await reload(api,()=>page.getByRole('button',{name:'再読込',exact:true}).click());
    assert.deepEqual(await values(await rb()),unsaved);
    const conflicted=await rb();
    assert.match(await conflicted.getByRole('alert').innerText(),/未保存入力を保持/);
    assert.ok(await conflicted.getByRole('button',{name:/^.+ - .+ - 保存$/}).isDisabled());
    assert.ok(await conflicted.getByRole('button',{name:b.kind+' - '+b.name+' - 削除',exact:true}).isDisabled());
    assert.deepEqual(await read(b.id),remote);
    await conflicted.getByRole('button',{name:/^.+ - .+ - 未保存入力を破棄$/}).click();await confirm();
    await page.waitForFunction(el=>el.value==='外部B',await (await rb()).getByLabel('名称',{exact:true}).elementHandle());
    assert.deepEqual(await values(await rb()),['外部B','外部値B','24']);
    const sent=['送信A','送信値A','11'],typed=['送信後A','送信後値A','12'];
    await edit(await ra(),...sent);
    let release,received;
    const hold=new Promise(resolve=>{release=resolve;});
    const started=new Promise(resolve=>{received=resolve;});
    const pattern='**'+api+'/'+a.id;
    await page.route(pattern,async route=>{
      if(route.request().method()==='PATCH'){received();await hold;}
      await route.continue();
    });
    const readback=page.waitForResponse(r=>new URL(r.url()).pathname===api&&r.request().method()==='GET');
    try {
      await (await ra()).getByRole('button',{name:/^.+ - .+ - 保存$/}).click();
      await started;
      await edit(await ra(),...typed);
    } finally {release();}
    assert.ok((await readback).ok());
    await page.getByRole('button',{name:'再読込',exact:true,disabled:false}).waitFor();
    await page.unroute(pattern);
    assert.deepEqual(await values(await ra()),typed);
    const after=await read(a.id);assert.deepEqual([after.name,after.value,after.order,after.revision],[sent[0],sent[1],Number(sent[2]),a.revision+1]);
    assert.deepEqual(await read(b.id),remote);
    await reload(api,async()=>{await (await ra()).getByRole('button',{name:/^.+ - .+ - 保存$/}).click();});
    const saved=await read(a.id);assert.deepEqual([saved.name,saved.value,saved.order,saved.revision],[typed[0],typed[1],Number(typed[2]),a.revision+2]);
    assert.deepEqual(await read(b.id),remote);
  });
});
