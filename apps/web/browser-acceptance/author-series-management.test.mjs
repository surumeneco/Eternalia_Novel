/** U27: canonical series management, real browser CRUD and DB scope. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);

test('U27: series management entry, scoped tag creation, memo save and direct logical deletion', {timeout:120_000},async()=>{
  const browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const root=id=>'/admin/series/'+id;
  const api=id=>base+'/api'+root(id);
  const headers={Origin:base};
  const token=randomUUID(),ownTag='own-'+token,otherTag='other-'+token,title='memo-'+token;
  const a=fixture.seriesA,b=fixture.seriesB;
  try{
    const other=await context.request.post(api(b)+'/masters/tags',{headers,data:{group:'Scope',name:otherTag,order:0}});
    assert.equal(other.status(),201,await other.text());
    const otherMemo=await context.request.post(api(b)+'/memos',{headers,data:{title:'other-'+title,body:'other-series',tags:[]}});
    assert.equal(otherMemo.status(),201,await otherMemo.text());
    const page=await context.newPage();await page.goto(base+root(a));
    await page.locator('main a[href="'+root(a)+'/masters/tags"]').click();
    await page.waitForURL(url=>url.pathname===root(a)+'/masters/tags');
    await page.getByRole('textbox',{name:'新規タググループ'}).fill('Scope');
    await page.getByRole('textbox',{name:'新規名称'}).fill(ownTag);
    await page.getByRole('button',{name:'追加',exact:true}).click();
    await page.getByText('項目を追加しました。',{exact:true}).waitFor();
    const tags=await (await context.request.get(api(a)+'/masters/tags')).json();
    const own=tags.find(tag=>tag.name===ownTag);assert.ok(own);
    assert.ok(!tags.some(tag=>tag.name===otherTag));
    await page.goto(base+root(a));
    await page.locator('main a[href="'+root(a)+'/memos"]').click();
    await page.waitForURL(url=>url.pathname===root(a)+'/memos');
    await page.locator('.memo-grid').waitFor();
    assert.equal(await page.locator('.memo-list button').filter({hasText:'other-'+title}).count(),0);
    await page.getByRole('button',{name:'新規メモ',exact:true}).click();
    const editor=page.locator('.memo-editor');
    await editor.locator('input[data-field="title"]').fill(title);
    await editor.locator('textarea').fill('scoped original');
    const select=editor.locator('select');
    assert.ok(!(await select.locator('option').allTextContents()).some(x=>x.includes(otherTag)));
    await select.selectOption(own.id);
    await editor.getByRole('button',{name:'タグを追加',exact:true}).click();
    // U23/AC-58: the actual shared master manager opens without leaving this draft.
    const manage=editor.getByRole('link',{name:'タグ管理',exact:true});
    await manage.scrollIntoViewIfNeeded();
    const scrollBefore=await page.evaluate(()=>window.scrollY);
    await manage.click();
    const manager=page.locator('dialog.tag-management-dialog[open]');
    await manager.getByRole('textbox',{name:'新規タググループ'}).fill('Scope');
    await manager.getByRole('textbox',{name:'新規名称'}).fill('from-memo-'+token);
    await manager.getByRole('button',{name:'編集に戻る',exact:true}).click();
    await page.locator('dialog.eternalia-dialog[open]').getByRole('button',{name:'編集を続ける',exact:true}).click();
    assert.equal(await manager.getByRole('textbox',{name:'新規名称'}).inputValue(),'from-memo-'+token);
    await manager.getByRole('button',{name:'追加',exact:true}).click();
    await manager.getByText('項目を追加しました。',{exact:true}).waitFor();
    await manager.getByRole('button',{name:'編集に戻る',exact:true}).click();
    await manager.waitFor({state:'hidden'});
    await select.locator('option').filter({hasText:'from-memo-'+token}).waitFor({state:'attached'});
    assert.equal(new URL(page.url()).pathname,root(a)+'/memos');
    assert.equal(await editor.locator('input[data-field="title"]').inputValue(),title);
    assert.equal(await editor.locator('textarea').inputValue(),'scoped original');
    assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-scrollBefore)<=2,'parent scroll is retained');
    assert.ok((await editor.locator('.tag-list').innerText()).includes(ownTag));
    assert.ok(!(await (await context.request.get(api(a)+'/memos')).json()).some(m=>m.title===title),'management did not save the draft');
    const added=(await (await context.request.get(api(a)+'/masters/tags')).json()).find(tag=>tag.name==='from-memo-'+token);
    assert.ok(added);
    await select.selectOption(added.id);
    await editor.getByRole('button',{name:'タグを追加',exact:true}).click();
    await editor.getByRole('button',{name:'保存',exact:true}).click();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    const memos=await (await context.request.get(api(a)+'/memos')).json();
    const memo=memos.find(m=>m.title===title);assert.ok(memo);assert.equal(memo.seriesId,a);assert.deepEqual(memo.tags,[own.id,added.id]);
    await editor.locator('textarea').fill('scoped updated');
    await editor.getByRole('button',{name:'保存',exact:true}).click();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    await editor.getByRole('button',{name:'メモを削除',exact:true}).click();
    await page.locator('dialog[open]').getByRole('button',{name:'キャンセル',exact:true}).click();
    assert.equal(await editor.locator('textarea').inputValue(),'scoped updated');
    await editor.getByRole('button',{name:'メモを削除',exact:true}).click();
    await page.locator('dialog[open]').getByRole('button',{name:'実行',exact:true}).click();
    await page.getByText('メモを削除しました。',{exact:true}).waitFor();
    assert.equal((await context.request.get(api(a)+'/memos/'+memo.id)).status(),404);
    assert.equal((await context.request.get(api(b)+'/memos/'+(await otherMemo.json()).id)).status(),200);
    const anonymous=await browser.newContext();
    for(const path of [root(a)+'/memos',root(a)+'/masters/tags']){
      const anon=await anonymous.newPage();await anon.goto(base+path);await anon.waitForURL(url=>url.pathname==='/login');assert.equal(await anon.locator('.memo-grid,.master-table').count(),0);await anon.close();
    }
    await anonymous.close();
  }finally{await browser.close();}
});

// CM-12 / AC-58: existing memo at narrow width, failed catalog refresh after returning from actual management.
test('MT06: narrow memo return preserves scroll, unsaved edits and ordered tags through refresh failure', {timeout:90000},async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,create,request,ready}=await openFixture();
  try{
    const mark='memo-return-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark);
    const root='/admin/series/'+series+'/memos',memoApi='/api'+root,tagApi='/api/admin/series/'+series+'/masters/tags';
    const tags=[];
    for(const name of ['甲','乙','丙','丁']){
      tags.push(await request('POST',tagApi,{group:mark,name,order:tags.length}));
    }
    const memo=await request('POST',memoApi,{title:mark,body:'保存済み本文',tags:tags.slice(0,3).map(t=>t.id)});
    const before=await request('GET',memoApi+'/'+memo.id);
    const page=await author.newPage();
    await page.setViewportSize({width:320,height:740});
    await page.goto(base+root);await ready(page);
    await page.locator('.memo-list button').filter({hasText:mark}).click();
    const editor=page.locator('.memo-editor'),picker=editor.locator('.tag-picker');
    const title=editor.locator('input[data-field="title"]'),body=editor.locator('textarea');
    const select=picker.locator('select'),options=()=>select.locator('option').evaluateAll(xs=>xs.filter(x=>x.value).map(x=>x.value));
    const selected=()=>picker.locator('.tag-list li span').allTextContents();
    await select.locator('option[value="'+tags[3].id+'"]').waitFor({state:'attached'});
    assert.deepEqual(await selected(),['甲','乙','丙']);
    await title.fill(mark+'-edited');await body.fill('未保存の本文');
    await picker.getByRole('button',{name:'乙を削除',exact:true}).click();
    await select.selectOption(tags[1].id);
    await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
    assert.deepEqual(await selected(),['甲','丙','乙']);
    const candidateBefore=await options();
    const manage=picker.getByRole('link',{name:'タグ管理',exact:true});
    await manage.scrollIntoViewIfNeeded();
    const scrollBefore=await page.evaluate(()=>window.scrollY);
    await manage.click();
    const dialog=page.locator('dialog.tag-management-dialog[open]');
    await dialog.getByRole('textbox',{name:'新規タググループ'}).fill(mark);
    await dialog.getByRole('textbox',{name:'新規名称'}).fill('戊');
    await dialog.getByRole('button',{name:'追加',exact:true}).click();
    await dialog.getByText('項目を追加しました。',{exact:true}).waitFor();
    const created=(await request('GET',tagApi)).find(t=>t.name==='戊');assert.ok(created);
    let reads=0;
    await page.route(url=>url.pathname===tagApi,route=>{
      if(route.request().method()!=='GET')return route.continue();
      reads++;
      return route.fulfill({status:503,contentType:'application/json',body:'{"message":"catalog refresh unavailable"}'});
    });
    await dialog.getByRole('button',{name:'編集に戻る',exact:true}).click();
    await dialog.waitFor({state:'hidden'});
    await picker.getByText('タグマスタを取得できません。',{exact:true}).waitFor();
    assert.ok(reads>0,'actual return refresh was attempted');
    assert.equal(new URL(page.url()).pathname,root);
    assert.equal(await title.inputValue(),mark+'-edited');
    assert.equal(await body.inputValue(),'未保存の本文');
    assert.deepEqual(await selected(),['甲','丙','乙']);
    assert.deepEqual(await options(),candidateBefore);
    const scrollAfter=await page.evaluate(()=>window.scrollY);
    console.log('MT06 narrow memo return',JSON.stringify({before:scrollBefore,after:scrollAfter,width:320,reads}));
    assert.ok(Math.abs(scrollAfter-scrollBefore)<=2,'parent scroll is retained');
    assert.deepEqual(await request('GET',memoApi+'/'+memo.id),before);
    await page.unrouteAll({behavior:'wait'});
    await picker.getByRole('button',{name:'再読込',exact:true}).click();
    await select.locator('option[value="'+created.id+'"]').waitFor({state:'attached'});
    assert.deepEqual(await selected(),['甲','丙','乙']);
    assert.equal(await picker.getByText('タグマスタを取得できません。',{exact:true}).count(),0);
    assert.equal(await title.inputValue(),mark+'-edited');
    assert.equal(await body.inputValue(),'未保存の本文');
    await editor.getByRole('button',{name:'保存',exact:true}).click();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    const saved=await request('GET',memoApi+'/'+memo.id);
    assert.equal(saved.revision,before.revision+1);
    assert.equal(saved.title,mark+'-edited');assert.equal(saved.body,'未保存の本文');
    assert.deepEqual(saved.tags,[tags[0].id,tags[2].id,tags[1].id]);
  }finally{await browser.close();}
});

// CM-12/ST-04/AC-48: full-app Tip creation and editing use the same ordered
// selection and management return contract. Preserve all parent inputs even
// if the actual catalog GET fails; only an explicit create/save may write.
test('MT06: Tip create and edit retain ordered tags and draft through failed management refresh', {timeout:120_000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,anon,create,request,get,publish,ready}=await openFixture();
  try{
    const mark='tip-return-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark);
    const category=await create('category',series,mark+'-category');
    const other=await create('series',null,mark+'-foreign');
    const tagApi='/api/admin/series/'+series+'/masters/tags';
    const tags=[];
    for(const name of ['甲','乙','丙','丁'])tags.push(await request('POST',tagApi,{group:mark,name,order:tags.length}));
    const foreign=await request('POST','/api/admin/series/'+other+'/masters/tags',{group:mark,name:'別シリーズ',order:0});
    const related=await create('tip',category,mark+'-related');
    const tip=await create('tip',category,mark+'-saved','保存済み本文',{tagIds:JSON.stringify(tags.slice(0,3).map(t=>t.id)),relatedTipIds:'[]'});
    for(const id of [series,category,tip])await publish(id);
    const before=await get(tip);
    const publicBefore=await anon.request.get(base+'/api/public/items/'+tip);
    assert.equal(publicBefore.status(),200);
    const published=await publicBefore.json();
    for(const mode of ['create','edit']){
      const creating=mode==='create';
      const root='/admin/series/'+series;
      const path=creating?root+'/create/tip/'+category:root+'/settings/tips/'+tip+'/edit';
      const page=await author.newPage();
      try{
        await page.setViewportSize({width:320,height:740});
        await page.goto(base+path);await ready(page);
        const form=page.locator(creating?'form.create-form':'.studio-editor form');
        const title=form.locator('input[data-field="title"]');
        const body=form.locator('textarea[data-field="body"]');
        const picker=form.locator('.tag-picker');
        const select=picker.getByRole('combobox',{name:'タグを選択'});
        const options=()=>select.locator('option').evaluateAll(xs=>xs.filter(x=>x.value).map(x=>x.value));
        const selected=()=>picker.locator('.tag-list li span').allTextContents();
        await select.locator('option[value="'+tags[3].id+'"]').waitFor({state:'attached'});
        assert.ok(!(await options()).includes(foreign.id));
        await title.fill(mark+'-'+mode);await body.fill('未保存の本文 '+mode);
        if(creating){
          for(const t of tags.slice(0,3)){await select.selectOption(t.id);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();}
        }
        assert.deepEqual(await selected(),['甲','乙','丙']);
        await picker.getByRole('button',{name:'乙を削除',exact:true}).click();
        await select.selectOption(tags[1].id);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
        assert.deepEqual(await selected(),['甲','丙','乙']);
        const relation=form.locator('.related-add select');
        await relation.selectOption(related);
        await form.locator('.related-add button').click();
        const retained=async()=>{
          assert.equal(new URL(page.url()).pathname,path);
          assert.equal(await title.inputValue(),mark+'-'+mode);
          assert.equal(await body.inputValue(),'未保存の本文 '+mode);
          assert.deepEqual(await selected(),['甲','丙','乙']);
          assert.deepEqual(await form.locator('.related-list .related-label span').allTextContents(),[mark+'-related']);
        };
        const candidates=await options(),manage=picker.getByRole('link',{name:'タグ管理',exact:true});
        assert.equal(await manage.getAttribute('href'),root+'/masters/tags');
        await manage.scrollIntoViewIfNeeded();
        const scrollBefore=await page.evaluate(()=>window.scrollY);
        const parentWrites=[];
        page.on('request',r=>{
          if(new URL(r.url()).pathname.startsWith('/api/admin/nodes')&&!['GET','HEAD','OPTIONS'].includes(r.method()))parentWrites.push(r.method());
        });
        await manage.click();
        const dialog=page.locator('dialog.tag-management-dialog[open]');
        const newName='追加-'+mode;
        await dialog.getByRole('textbox',{name:'新規タググループ'}).fill(mark);
        await dialog.getByRole('textbox',{name:'新規名称'}).fill(newName);
        await dialog.getByRole('button',{name:'追加',exact:true}).click();
        await dialog.getByText('項目を追加しました。',{exact:true}).waitFor();
        const added=(await request('GET',tagApi)).find(t=>t.name===newName);assert.ok(added);
        let reads=0;
        await page.route(url=>url.pathname===tagApi,route=>{
          if(route.request().method()!=='GET')return route.continue();
          reads++;
          return route.fulfill({status:503,json:{message:'catalog refresh unavailable'}});
        });
        await dialog.getByRole('button',{name:'編集に戻る',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        await picker.getByText('タグマスタを取得できません。',{exact:true}).waitFor();
        assert.ok(reads>0);
        await retained();assert.deepEqual(await options(),candidates);
        assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-scrollBefore)<=2,'parent scroll retained: '+mode);
        assert.deepEqual(parentWrites,[]);
        assert.deepEqual(await get(tip),before);
        if(creating)assert.ok(!(await request('GET','/api/admin/nodes')).some(n=>n.draft.title===mark+'-create'));
        await page.unrouteAll({behavior:'wait'});
        await picker.getByRole('button',{name:'再読込',exact:true}).click();
        await select.locator('option[value="'+added.id+'"]').waitFor({state:'attached'});
        assert.equal(await picker.getByText('タグマスタを取得できません。',{exact:true}).count(),0);
        await retained();
        await select.selectOption(added.id);await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
        const savedTitle=mark+'-'+mode;
        const mutation=page.waitForResponse(r=>r.request().method()===(creating?'POST':'PATCH')&&new URL(r.url()).pathname==='/api/admin/nodes'+(creating?'':'/'+tip));
        await form.getByRole('button',{name:creating?'作成':'下書きを保存',exact:true}).click();
        const result=await mutation;assert.equal(result.status(),creating?201:200);
        const saved=creating?(await request('GET','/api/admin/nodes')).find(n=>n.draft.title===savedTitle):await get(tip);
        assert.ok(saved);assert.equal(saved.parentId,category);
        assert.equal(saved.draft.title,savedTitle);assert.equal(saved.draft.body,'未保存の本文 '+mode);
        assert.deepEqual(JSON.parse(saved.draft.details.tagIds),[tags[0].id,tags[2].id,tags[1].id,added.id]);
        assert.deepEqual(JSON.parse(saved.draft.details.relatedTipIds),[related]);
        if(creating){assert.equal(saved.published,null);assert.deepEqual(await get(tip),before);}
        else assert.equal(saved.revision,before.revision+1);
        const response=await anon.request.get(base+'/api/public/items/'+tip);
        assert.equal(response.status(),200);assert.deepEqual(await response.json(),published);
      }finally{await page.close();}
    }
  }finally{await browser.close();}
});

test('W09 MT06: tag catalog failure never exposes internal identifiers or loses selection', {timeout:90000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {selectUiLanguage}=await import('./ui-language.mjs');
  const {browser,author,create,request,get,ready}=await openFixture();
  try {
    const series=await create('series',null,'tags-'+randomUUID()),category=await create('category',series,'人物');
    const root='/admin/series/'+series,tagApi='/api'+root+'/masters/tags';
    const tags=[];
    for(const name of ['先頭','末尾'])tags.push(await request('POST',tagApi,{group:'分類',name,order:tags.length}));
    const ids=tags.map(t=>t.id);
    const memo=await request('POST','/api'+root+'/memos',{title:'手元のメモ',body:'記録',tags:ids});
    const tip=await create('tip',category,'設定','概要',{tagIds:JSON.stringify(ids)});
    for(const isMemo of [true,false]){
      const page=await author.newPage();
      page.setDefaultTimeout(6000);
      let state='offline';
      await page.route(url=>url.pathname===tagApi,route=>{
        if(state==='offline')return route.fulfill({status:503,json:{message:'unavailable'}});
        if(state==='missing')return route.fulfill({status:200,json:tags.slice(1)});
        if(state==='wrong')return route.fulfill({status:200,json:[{...tags[0],name:'別シリーズの名前',seriesId:randomUUID()}]});
        return route.continue();
      });
      await page.goto(base+root+(isMemo?'/memos':'/settings/tips/'+tip+'/edit'));await ready(page);
      if(isMemo)await page.locator('.memo-list button').first().click();
      const picker=page.locator('.tag-picker'),selected=picker.locator('.tag-list li span');
      const retry=picker.getByRole('button',{name:'再読込',exact:true});
      const error=picker.getByText('タグマスタを取得できません。',{exact:true});
      await error.waitFor();
      const ensureNoIds=async()=>{
        const text=await page.locator('main').innerText();
        const labels=await picker.locator('.tag-list button').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label')));
        assert.equal(new Set(labels).size,2);
        for(const id of ids)assert.ok(!text.includes(id)&&!labels.some(label=>label.includes(id)));
      };
      await ensureNoIds();
      const content=page.locator(isMemo?'.memo-editor textarea':'.studio-editor form textarea').first();
      await content.fill('未保存の編集');
      const writes=[];
      page.on('request',req=>{if(new URL(req.url()).pathname.startsWith('/api/admin/')&&req.method()!=='GET')writes.push(req.method());});
      await picker.locator('input[type=search]').press('Enter');
      state='missing';await retry.click();await error.waitFor({state:'hidden'});
      await picker.getByText('未登録のタグ（1）',{exact:true}).waitFor();
      assert.deepEqual(await selected.allTextContents(),['未登録のタグ（1）','末尾']);await ensureNoIds();
      state='wrong';await retry.click();await error.waitFor();
      assert.equal(await page.getByText('別シリーズの名前').count(),0);
      await ensureNoIds();
      state='ready';await retry.click();await error.waitFor({state:'hidden'});
      await picker.getByText('先頭',{exact:true}).waitFor();
      assert.deepEqual(await selected.allTextContents(),['先頭','末尾']);
      assert.equal(await content.inputValue(),'未保存の編集');
      assert.deepEqual(writes,[]);
      if(isMemo){
        await selectUiLanguage(page,'en');
        const stamp=page.locator('.memo-list time');
        assert.equal(await stamp.getAttribute('datetime'),memo.updatedAt);
        assert.equal(await stamp.innerText(),await page.evaluate(s=>new Date(s).toLocaleDateString('en-US'),memo.updatedAt));
        await selectUiLanguage(page,'ja');
        assert.equal(await stamp.innerText(),await page.evaluate(s=>new Date(s).toLocaleDateString('ja-JP'),memo.updatedAt));
        assert.deepEqual((await request('GET','/api'+root+'/memos/'+memo.id)).tags,ids);
      }else assert.deepEqual(JSON.parse((await get(tip)).draft.details.tagIds),ids);
      await page.close();
    }
  }finally{await browser.close();}
});

test('W09 MT06: the return action stays reachable above a scrolling tag table', {timeout:90000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {browser,author,create,request,ready}=await openFixture();
  try {
    const series=await create('series',null,'long-'+randomUUID()),root='/admin/series/'+series;
    for(let i=0;i<32;i++)await request('POST','/api'+root+'/masters/tags',{group:'分類',name:'タグ'+i,order:i});
    for(const width of [320,1280]){
      const page=await author.newPage();page.setDefaultTimeout(6000);
      await page.setViewportSize({width,height:620});
      await page.goto(base+root+'/memos');await ready(page);
      await page.locator('.memo-actions button').first().click();
      const opener=page.locator('.tag-picker a[aria-haspopup=dialog]');
      await opener.click();
      const dialog=page.locator('dialog.tag-management-dialog[open]');
      await dialog.getByRole('textbox',{name:'新規名称'}).waitFor();
      const rows=dialog.locator('.master-table tbody tr');
      await rows.nth(32).waitFor({state:'attached'});
      assert.equal(await rows.count(),33);
      const metrics=await dialog.evaluate(el=>{
        const scroll=el.querySelector('.tag-management-content')??el;
        const button=el.querySelector('.tag-management-actions button');
        const initial=button.getBoundingClientRect().top;
        scroll.scrollTop=scroll.scrollHeight;
        const rect=button.getBoundingClientRect();
        return {scrolled:scroll.scrollTop>0,visible:rect.top>=0&&rect.bottom<=innerHeight,stationary:Math.abs(initial-rect.top)<1};
      });
      assert.deepEqual(metrics,{scrolled:true,visible:true,stationary:true});
      await dialog.getByRole('button',{name:'編集に戻る'}).click();
      await dialog.waitFor({state:'hidden'});
      assert.equal(await opener.evaluate(el=>el===document.activeElement),true);
      await page.close();
    }
  }finally{await browser.close();}
});
