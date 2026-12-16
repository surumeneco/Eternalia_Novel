/** Independent MT06 diagnostics. No fixture logic is installed in the product. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../apps/web/tests/generated/reader-contract-driver.mjs';
import { parseTipTags, parseTipTagIds, parseTipRelationIds } from '../packages/contracts/dist/index.js';

test('Only tags lose their item cap. UUID, type, uniqueness and label checks still apply', () => {
  for (const n of [0,1,29,30,31,32,128,256,1024]) {
    const ids = Array.from({length:n}, () => randomUUID());
    const raw = JSON.stringify(ids);
    assert.deepEqual(parseTipTagIds(raw),ids);
    assert.deepEqual(parseTipTags(raw),ids);
    if (n <= 30) assert.deepEqual(parseTipRelationIds(raw),ids);
    else assert.throws(() => parseTipRelationIds(raw));
    if (n) assert.throws(() => parseTipTagIds(JSON.stringify([...ids, ids[0].toUpperCase()])));
  }
  for (const raw of ['null','{}','false','[null]','[42]','[{}]','[""]','["t","t"]','[" x"]','invalid']) {
    assert.throws(() => parseTipTagIds(raw));
    assert.throws(() => parseTipTags(raw));
  }
  assert.throws(() => parseTipTags(JSON.stringify(['名'.repeat(101)])));
});

test('Ordered 64-tag writes survive retrieval. Invalid writes are atomic. Recovery preserves the editor', { timeout:180000 }, async () => {
  const { base,browser,author,anon,request,create,get,publish,tag,ready } = await openFixture();
  try {
    const mark='boundary-'+randomUUID().slice(0,8);
    const series=await create('series',null,mark);
    const category=await create('category',series,mark+'-cat');
    const foreign=await tag(await create('series',null,mark+'-other'),'other-series');
    const tags=[];
    for (let i=0;i<259;i++) tags.push(await tag(series,'資料'+String(i).padStart(3,'0')));
    const ordered=tags.slice(0,64).reverse(), ids=ordered.map(t=>t.id), labels=ordered.map(t=>t.name);
    const root='/admin/series/'+series, tagApi='/api'+root+'/masters/tags', memoApi='/api'+root+'/memos';
    const tip=await create('tip',category,mark+'-tip','original',{tagIds:JSON.stringify(ids)});
    for (const id of [series,category,tip]) await publish(id);
    const memo=await request('POST',memoApi,{title:mark+'-memo',body:'private',tags:ids});
    const memoPath=memoApi+'/'+memo.id;
    const tipBefore=await get(tip), memoBefore=await request('GET',memoPath);
    assert.deepEqual(JSON.parse(tipBefore.draft.details.tagIds), ids);
    assert.deepEqual(memoBefore.tags,ids);
    const publicURL=base+'/api/public/items/'+tip, publicBefore=await (await anon.request.get(publicURL)).json();
    assert.deepEqual(JSON.parse(publicBefore.content.details.tags), labels);
    assert.ok(!('tagIds' in publicBefore.content.details));
    const invalid=[foreign.id,ids[1].toUpperCase(),randomUUID(),'invalid'];
    for (const id of invalid) {
      const data=[...ids,id], headers={Origin:base};
      const tipResult=await author.request.patch(base+'/api/admin/nodes/'+tip, {headers, data:{
        expectedRevision:tipBefore.revision,
        content:{title:'must-not-commit',body:'discard',details:{tagIds:JSON.stringify(data)}},
      }});
      assert.equal(tipResult.status(),400,'Tip rejects invalid tail');
      const memoResult=await author.request.patch(base+memoPath,{headers,data:{
        expectedRevision:memoBefore.revision,title:'must-not-commit',body:'discard',tags:data,
      }});
      assert.equal(memoResult.status(),400,'Memo rejects invalid tail');
      assert.deepEqual(await get(tip),tipBefore);
      assert.deepEqual(await request('GET',memoPath),memoBefore);
      assert.deepEqual(await (await anon.request.get(publicURL)).json(),publicBefore);
    }
    console.log('64 ordered IDs, 64 published names, 8 rejected writes with unchanged data');
    const many=tags.slice(0,257).reverse(), manyIds=many.map(t=>t.id);
    assert.ok(JSON.stringify(manyIds).length > 10000);
    const bulkTip=await create('tip',category,mark+'-bulk','large',{tagIds:JSON.stringify(manyIds)});
    await publish(bulkTip);
    const original=await get(bulkTip);
    assert.deepEqual(JSON.parse(original.draft.details.tagIds),manyIds);
    const viewURL=base+'/api/public/items/'+bulkTip;
    const published=async()=> (await (await anon.request.get(viewURL)).json()).content.details;
    const snapshot=await published();
    assert.deepEqual(JSON.parse(snapshot.tags),many.map(t=>t.name));
    assert.ok(!('tagIds' in snapshot));
    const moved=[...many.slice(1),many[0],tags[257]], movedIds=moved.map(t=>t.id);
    await request('PATCH','/api/admin/nodes/'+bulkTip,{expectedRevision:original.revision,
      content:{title:mark+'-reordered',body:'new',details:{tagIds:JSON.stringify(movedIds)}}});
    assert.deepEqual(JSON.parse((await get(bulkTip)).draft.details.tagIds),movedIds);
    assert.deepEqual(await published(),snapshot);
    await publish(bulkTip);
    assert.deepEqual(JSON.parse((await published()).tags),moved.map(t=>t.name));
    const bulkMemo=await request('POST',memoApi,{title:'private-'+randomUUID(),body:'memo',tags:manyIds});
    const bulkMemoPath=memoApi+'/'+bulkMemo.id;
    assert.deepEqual((await request('GET',bulkMemoPath)).tags,manyIds);
    await request('PATCH',bulkMemoPath,{expectedRevision:bulkMemo.revision,title:'renamed',body:'still-private',tags:movedIds});
    assert.deepEqual((await request('GET',bulkMemoPath)).tags,movedIds);
    assert.equal((await anon.request.get(base+bulkMemoPath)).status(),401);
    const page=await author.newPage();
    try {
      await page.setViewportSize({width:390,height:844});
      await page.goto(base+root+'/settings/tips/'+bulkTip+'/edit');
      await ready(page);
      const form=page.locator('.studio-editor form'), picker=form.locator('.tag-picker');
      const select=picker.locator('select'), rest=tags[258];
      await select.locator('option[value="'+rest.id+'"]').waitFor({state:'attached'});
      assert.deepEqual(await picker.locator('.tag-list li span').allTextContents(),moved.map(t=>t.name));
      await select.selectOption(rest.id);
      await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
      const saved=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/admin/nodes/'+bulkTip && r.request().method()==='PATCH');
      await form.getByRole('button',{name:'下書きを保存',exact:true}).click();
      assert.equal((await saved).status(),200);
      assert.deepEqual(JSON.parse((await get(bulkTip)).draft.details.tagIds),[...movedIds,rest.id]);
      assert.deepEqual(JSON.parse((await published()).tags),moved.map(t=>t.name));
      console.log('257 tags created, 258 reordered and republished, 259 saved through UI, memo separate');
    } finally {await page.close();}
    for (const what of ['tip-edit','tip-create','memo']) {
      const page=await author.newPage();
      page.setDefaultTimeout(13000);
      try {
        const path=root+(what==='memo'?'/memos':what==='tip-create'?'/create/tip/'+category:'/settings/tips/'+tip+'/edit');
        await page.setViewportSize({width:320,height:740});
        await page.goto(base+path);
        await ready(page);
        if(what==='memo')await page.locator('.memo-list button').filter({hasText:mark}).click();
        const form=page.locator(what==='memo'?'.memo-editor':what==='tip-create'?'form.create-form':'.studio-editor form');
        const title=form.locator('input[maxlength="150"]'), body=form.locator(what==='memo'?'textarea':'textarea[maxlength="100000"]');
        const picker=form.locator('.tag-picker'),select=picker.locator('select');
        const selected=()=>picker.locator('.tag-list li span').allTextContents();
        const options=()=>select.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value).filter(Boolean));
        await select.locator('option[value="'+tags[64].id+'"]').waitFor({state:'attached'});
        await title.fill(mark+'-'+what+'-editing');
        await body.fill('unsaved text');
        const pick=async item=>{
          await select.selectOption(item.id);
          await picker.getByRole('button',{name:'タグを追加',exact:true}).click();
        };
        if (what==='tip-create') for(const item of ordered.slice(0,31)) await pick(item);
        const expected=what==='tip-create'?labels.slice(0,31):labels;
        assert.deepEqual(await selected(),expected);
        const previous=await options(), manage=picker.getByRole('link',{name:'タグ管理',exact:true});
        const writes=[];
        page.on('request',r=>{ if(!['OPTIONS','GET','HEAD'].includes(r.method())) writes.push(r.method()+' '+new URL(r.url()).pathname); });
        await manage.scrollIntoViewIfNeeded();
        const scrollBefore=await page.evaluate(()=>window.scrollY);
        await manage.click();
        const dialog=page.locator('dialog.tag-management-dialog[open]');
        await dialog.getByRole('textbox',{name:'新規名称'}).waitFor();
        let reads=0;
        // Model a successful HTTP response containing an item from a different series.
        await page.route(url=>url.pathname===tagApi, route=>{
          if(route.request().method()!=='GET')return route.continue();
          reads++;
          return route.fulfill({status:200,json:[tags[64],foreign]});
        });
        await dialog.getByRole('button',{name:'編集に戻る',exact:true}).click();
        await dialog.waitFor({state:'hidden'});
        await picker.getByText('タグマスタを取得できません。',{exact:true}).waitFor();
        assert.ok(reads>0);
        assert.deepEqual(await options(),previous);
        assert.deepEqual(await selected(),expected);
        assert.equal(await title.inputValue(),mark+'-'+what+'-editing');
        assert.equal(await body.inputValue(),'unsaved text');
        assert.equal(await manage.evaluate(el=>document.activeElement===el),true);
        const delta=await page.evaluate(()=>window.scrollY)-scrollBefore;
        assert.ok(Math.abs(delta)<=2,what+' scroll moved '+delta);
        await page.unrouteAll({behavior:'wait'});
        await picker.getByRole('button',{name:'再読込',exact:true}).click();
        await picker.getByText('タグマスタを取得できません。',{exact:true}).waitFor({state:'hidden'});
        assert.ok(!(await options()).includes(foreign.id));
        await pick(tags[64]);
        assert.deepEqual(await selected(),[...expected,tags[64].name]);
        assert.deepEqual(writes,[]);
        assert.deepEqual(await get(tip),tipBefore);
        assert.deepEqual(await request('GET',memoPath),memoBefore);
        console.log(what, {selected:expected.length,delta,reads,afterRecovery:(await selected()).length});
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
});
