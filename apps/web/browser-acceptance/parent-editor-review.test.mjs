import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

async function fixture(run) {
  const env=await openFixture();
  try{
    const series=await env.create('series',null,'author editor '+randomUUID());
    const page=await env.author.newPage();
    page.setDefaultTimeout(10000);
    await page.setViewportSize({width:1440,height:850});
    await run({...env,page,series,root:env.base+'/admin/series/'+series});
  }finally{await env.browser.close();}
}

async function expireSession(page,author){
  await author.clearCookies();
  await Promise.all([
    page.waitForResponse(r=>r.url().endsWith('/api/auth/me')),
    page.evaluate(()=>{
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    }),
  ]);
  await page.locator('[data-author-logout]').waitFor({state:'detached'});
}

for(const kind of ['tipSection','grammar']){
  test(kind+' row actions and conflict comparison preserve both drafts',{timeout:90000},()=>fixture(async({create,page,series,root,request,get})=>{
    const setting=kind==='tipSection';
    const parent=setting?await create('category',series,'所属'):series;
    const owner=await create(setting?'tip':'language',parent,'親');
    const one=await create(kind,owner,'同名','保存済み');
    const two=await create(kind,owner,'同名','そのまま');
    await page.goto(root+(setting?'/settings/tips/':'/dictionaries/languages/')+owner+'/edit');
    const first=page.locator('[data-child="'+one+'"]'),second=page.locator('[data-child="'+two+'"]');
    await second.waitFor();
    for(const icon of ['arrow-up','arrow-down','trash3']){
      const button=row=>row.locator('.child-row button:has(.bi-'+icon+')');
      assert.ok(await button(first).isVisible(),icon);
      assert.notEqual(await button(first).getAttribute('aria-label'),await button(second).getAttribute('aria-label'),icon);
      if(icon==='trash3'){
        const row=await first.locator('.child-row').boundingBox(),trash=await button(first).boundingBox();
        assert.ok(Math.abs(row.x+row.width-trash.x-trash.width)<2);
      }
    }
    const outer=page.locator('.studio-editor form > label input[data-field=title]');
    await outer.fill('親の未保存');
    await first.locator('.child-name').click();
    const draft=first.locator('fieldset.section-draft');
    await draft.waitFor();
    assert.equal(await first.locator('.jst-field:visible').count(),0);
    assert.ok(await draft.locator('.bi-broadcast').isVisible());
    assert.ok(await draft.locator('.bi-ban').isVisible());
    await draft.locator('button:has(.bi-calendar-plus)').click();
    const date=first.locator('.jst-field input[type=text]');
    await date.fill('2099-11-10 10:01:09');
    for(const name of ['日付をリセット','今すぐ公開','公開予約']){
      const button=first.getByRole('button',{name});
      assert.equal(await button.count(),1);
      assert.ok((await button.getAttribute('aria-label')).includes('同名'));
      assert.equal(await page.getByRole('button',{name,exact:true}).count(),1);
    }
    const reset=await first.getByRole('button',{name:'日付をリセット'}).boundingBox();
    assert.ok(Math.abs(reset.x-(await date.boundingBox()).x)<2);
    const body=draft.locator('textarea');
    await body.fill('手元の本文');
    for(const action of [second.locator('.child-name'),first.locator('.child-name'),page.locator('.page-title button:has(.bi-arrow-clockwise)')]){
      await action.click();
      const dialog=page.locator('dialog[open]');
      const discarded=await dialog.locator('.dialog-targets').innerText();
      assert.ok(discarded.includes('親')&&discarded.includes('同名 (#1)'),discarded);
      await dialog.press('Escape');
      await dialog.waitFor({state:'hidden'});
      assert.equal(await body.inputValue(),'手元の本文');
      assert.equal(await outer.inputValue(),'親の未保存');
    }
    const initial=await get(one);
    await request('PATCH','/api/admin/nodes/'+one,{expectedRevision:initial.revision,content:{...initial.draft,body:'別画面の本文'}});
    await draft.getByRole('button',{name:setting?'この項目を保存':'文法を保存'}).click();
    const alert=draft.getByRole('alert');await alert.waitFor();
    assert.match(await alert.innerText(),/同名.*保存できません/);
    const review=draft.getByRole('button',{name:'最新の下書きを確認'});
    await review.click();
    const dialog=page.locator('dialog[open]');
    assert.match(await dialog.innerText(),/別画面の本文/);
    assert.match(await dialog.innerText(),/手元の本文/);
    await dialog.getByRole('button',{name:'入力を保持して戻る'}).click();
    assert.equal(await body.inputValue(),'手元の本文');
    assert.equal(await outer.inputValue(),'親の未保存');
    assert.equal((await get(one)).draft.body,'別画面の本文');
    await review.click();
    await dialog.locator('.dialog-confirm').click();
    await draft.getByRole('status').filter({hasText:'保存しました'}).waitFor();
    assert.equal((await get(one)).draft.body,'手元の本文');
    assert.equal((await get(two)).draft.body,'そのまま');
    assert.equal((await get(owner)).draft.title,'親');
    assert.equal(await date.inputValue(),'2099-11-10 10:01:09');
    await first.getByRole('button',{name:'日付をリセット'}).click();
    await first.locator('button:has(.bi-broadcast)').click();
    await dialog.locator('.dialog-confirm').click();
    await page.locator('.tip-section-list .status-success,.language-grammar-list .status-success').waitFor();
    const row=first.locator('.child-row');
    assert.deepEqual(await row.locator('.publication-status').allInnerTexts(),['公開','不可']);
    assert.equal(await row.locator('.scheduled-edition').count(),0);
    await first.locator('button:has(.bi-ban)').click();
    await dialog.locator('.dialog-confirm').click();
    await row.locator('[data-state=private]').waitFor();
    await first.locator('button:has(.bi-broadcast)').click();
    assert.match(await dialog.locator('#dialog-message').innerText(),/保存済みの原稿を公開/);
    await dialog.locator('.dialog-confirm').click();
    await row.locator('[data-state=public]').waitFor();
    assert.equal(await outer.inputValue(),'親の未保存');
  }));

  test(kind+' displays its own status, reader status and both schedules under a private parent',{timeout:90000},()=>fixture(async({create,page,series,root,publish,request,get})=>{
    const setting=kind==='tipSection';
    const parent=setting?await create('category',series,'所属'):series;
    const owner=await create(setting?'tip':'language',parent,'親');
    const one=await create(kind,owner,'初回'),two=await create(kind,owner,'次稿');
    for(const id of new Set([series,parent,owner,two]))await publish(id);
    for(const id of [one,two])await request('POST','/api/admin/nodes/'+id+'/publish',{
      expectedRevision:(await get(id)).revision,publicSince:Date.parse('2099-01-02T23:45:09+09:00'),reservation:true,
    });
    await request('POST','/api/admin/nodes/'+owner+'/visibility',{expectedRevision:(await get(owner)).revision,isPublic:false,publicSince:null});
    await page.goto(root+(setting?'/settings/tips/':'/dictionaries/languages/')+owner+'/edit');
    for(const [id,state,when] of [[one,'未公開','初回予約'],[two,'公開','次稿予約']]){
      const row=page.locator('[data-child="'+id+'"] .child-row');
      await row.waitFor();
      assert.deepEqual(await row.locator('.publication-status').allInnerTexts(),[state,'不可']);
      const text=await row.innerText();
      assert.ok(text.includes('親による非公開')&&text.includes(when)&&text.includes('2099-01-02 23:45:09 JST'),text);
    }
    assert.deepEqual(await page.locator('.publication-editor .publication-status').allInnerTexts(),['非公開','不可']);
    assert.ok(await page.locator('.publication-editor .bi-ban').count()===0);
  }));
}

test('same-title chapter deletion identifies the owning volume, part and saved chapter number',{timeout:90000},()=>fixture(async({create,page,series,root,get})=>{
  const volume=await create('volume',series,'第一編');
  const part=await create('part',volume,'第一部');
  const nextVolume=await create('volume',series,'第二編');
  const nextPart=await create('part',nextVolume,'第一部');
  const otherVolume=await create('volume',series,'第一編');
  const otherPart=await create('part',otherVolume,'第一部');
  const first=await create('chapter',part,'同じ章題','最初');
  const second=await create('chapter',part,'同じ章題','続き');
  const third=await create('chapter',nextPart,'同じ章題','別の編');
  const fourth=await create('chapter',otherPart,'同じ章題','同名の編');
  const targets=new Set();
  for(const id of [first,second,third,fourth]){
    const before=await get(id);
    const parent=await get(before.parentId),ancestor=await get(parent.parentId);
    const owner=ancestor.draft.title+' (#'+(ancestor.order+1)+') › '+parent.draft.title+' (#'+(parent.order+1)+')';
    await page.goto(root+'/stories/chapters/'+id+'/edit');
    const button=page.locator('.page-title button:has(.bi-trash3)');
    await button.waitFor();
    const name=await button.getAttribute('aria-label');
    const title='同じ章題 (#'+(before.order+1)+')';
    assert.ok(name.includes(owner+' › '+title+' - '),name);
    await button.click();
    const dialog=page.locator('dialog[open]');
    const target=await dialog.locator('.admin-target').textContent();
    assert.ok(target.includes(owner)&&target.includes(title),target);
    assert.ok(!targets.has(target),target);
    targets.add(target);
    await dialog.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual(await get(id),before);
  }
}));

test('restoring conflicting setting input twice keeps review mandatory and hides comparisons on session loss',{timeout:90000},()=>fixture(async({create,page,series,root,get,request,author})=>{
  const category=await create('category',series,'所属');
  const owner=await create('tip',category,'親');
  const id=await create('tipSection',owner,'詳細','作成時の本文');
  await page.goto(root+'/settings/tips/'+owner+'/edit?section='+id);
  const section=page.locator('.tip-section-list'), field=section.locator('textarea');
  const dialog=page.locator('dialog.eternalia-dialog[open]');
  await field.fill('手元の本文');
  const initial=await get(id);
  await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:initial.revision,content:{...initial.draft,body:'最新の本文'}});
  const review=section.getByRole('button',{name:'最新の下書きを確認'});
  for(let attempt=0;attempt<2;attempt++){
    await page.reload();
    await section.getByRole('button',{name:'入力を復元',exact:true}).click();
    await dialog.getByRole('button',{name:'復元',exact:true}).click();
    await review.waitFor();
    assert.equal(await field.inputValue(),'手元の本文');
    assert.ok(await section.getByRole('button',{name:'この項目を保存'}).isDisabled());
  }
  await review.click();
  const text=await dialog.innerText();
  assert.ok(text.includes('最新の本文')&&text.includes('手元の本文'));
  assert.equal((await get(id)).draft.body,'最新の本文');
  await expireSession(page,author);
  await dialog.waitFor({state:'hidden'});
  assert.ok(await review.isDisabled());
  assert.equal(await field.inputValue(),'手元の本文');
}));

for(const pending of [false,true]){
  test('setting editor closes '+(pending?'pending':'open')+' comparisons on session loss without erasing local input',{timeout:90000},()=>fixture(async({author,create,page,series,root,get,request})=>{
    const category=await create('category',series,'地形');
    const owner=await create('tip',category,'海辺','初稿');
    await page.goto(root+'/settings/tips/'+owner+'/edit');
    const field=page.locator('.studio-editor form > label input[data-field=title]');
    await field.fill('手元の題');
    const initial=await get(owner);
    await request('PATCH','/api/admin/nodes/'+owner,{expectedRevision:initial.revision,content:{...initial.draft,title:'別の画面での変更'}});
    await page.getByRole('button',{name:'下書きを保存',exact:true}).click();
    const review=page.locator('.draft-conflict button'), dialog=page.locator('dialog.eternalia-dialog[open]');
    await review.waitFor();
    const intercepted=Promise.withResolvers(), release=Promise.withResolvers();
    if(pending)await page.route('**/api/admin/editor-context?*',async route=>{
      const response=await route.fetch();
      intercepted.resolve();
      await release.promise;
      await route.fulfill({response});
    });
    try{
      await review.click();
      if(pending)await intercepted.promise;
      else assert.match(await dialog.innerText(),/別の画面での変更/);
      await expireSession(page,author);
    }finally{release.resolve();}
    await page.waitForFunction(()=>!document.querySelector('.page-title button:has(.bi-arrow-clockwise)')?.disabled);
    await dialog.waitFor({state:'hidden'});
    assert.ok(await review.isDisabled());
    assert.equal(await page.getByText('別の画面での変更',{exact:false}).count(),0);
    assert.equal(await field.inputValue(),'手元の題');
  }));
}

test('R1 category move identifies both the current and selected same-name categories',()=>fixture(async({create,page,series,root,get})=>{
  const first=await create('category',series,'場所');
  const second=await create('category',series,'場所');
  const third=await create('category',series,'場所');
  const unique=await create('category',series,'人物');
  const tip=await create('tip',first,'白い塔');
  await page.goto(root+'/settings/tips/'+tip+'/edit');
  const destination=page.getByRole('combobox',{name:'移動先カテゴリ'});
  const current=page.locator('.topic-path a[href*="/settings/categories/"]');
  const move=page.getByRole('button',{name:'カテゴリを変更'});
  await destination.waitFor();
  assert.deepEqual(await destination.locator('option').evaluateAll(items=>items.map(o=>[o.value,o.text])),
    [[first,'場所 (#1)'],[second,'場所 (#2)'],[third,'場所 (#3)'],[unique,'人物']]);
  assert.equal(await destination.inputValue(),first);
  assert.ok(await move.isDisabled());
  await destination.selectOption({label:'場所 (#2)'});
  assert.equal(await current.innerText(),'場所 (#1)');
  assert.equal(await destination.inputValue(),second);
  await move.click();
  await page.getByText('下書きのカテゴリを移動しました。',{exact:false}).waitFor();
  assert.equal((await get(tip)).parentId,second);
  assert.equal(await current.innerText(),'場所 (#2)');
  assert.ok(await move.isDisabled());
}));

// Native options and accessible names can collapse spaces. Compare what the
// author can distinguish, and separately verify the actual persisted target.
const titles=['場所','場所','場所 (#2)','ガラス','カ\u3099ラス','川の  ほとり','川の ほとり'];
const labels=['場所 (#1)','場所 (#2)','場所 (#2) (#3)','ガラス (#4)','ガラス (#5)','川の ほとり (#6)','川の ほとり (#7)'];
const rendered=value=>value.normalize('NFC').replace(/\s+/g,' ').trim();
async function namedSiblings(create,kind,series){
  const ids=[];
  for(const title of titles)ids.push(await create(kind,series,title));
  return ids;
}

test('C01-6 display collisions: category choices and breadcrumbs survive moving and reopening at 390px',()=>fixture(async({create,page,series,root,get,ready})=>{
  const categories=await namedSiblings(create,'category',series);
  const tip=await create('tip',categories[0],'灯台');
  await page.setViewportSize({width:390,height:844});
  await page.goto(root+'/settings/tips/'+tip+'/edit');
  const select=page.getByRole('combobox',{name:'移動先カテゴリ'});
  const crumb=page.locator('.topic-path a[href*="/settings/categories/"]');
  await select.waitFor();
  assert.deepEqual((await select.locator('option').allTextContents()).map(rendered),labels);
  for(const [i,id] of categories.entries()){
    if(i){
      await select.selectOption(id);
      await page.getByRole('button',{name:'カテゴリを変更'}).click();
      await page.getByText('下書きのカテゴリを移動しました。',{exact:false}).waitFor();
      assert.equal((await get(tip)).parentId,id);
      await page.reload();await ready(page);
    }
    assert.equal(await select.inputValue(),id);
    assert.equal(rendered(await select.locator(':checked').innerText()),labels[i]);
    assert.equal(rendered(await crumb.innerText()),labels[i]);
    assert.equal((await get(id)).draft.title,titles[i]);
  }
}));

test('C01-6 display collisions: related and reference controls retain their parent identities through selection and search',()=>fixture(async({create,page,series,root,get,ready})=>{
  const categories=await namedSiblings(create,'category',series);
  const tip=await create('tip',categories[0],'灯台');
  const ids=[];
  for(const id of categories)ids.push(await create('tip',id,'岬'));
  await page.setViewportSize({width:1366,height:844});
  await page.goto(root+'/settings/tips/'+tip+'/edit');await ready(page);
  const input=page.locator('.related-add input');
  await input.fill('岬');
  for(const [i,id] of ids.entries()){
    const target=page.locator('.related-add [data-candidate-id="'+id+'"]');
    assert.equal(rendered(await target.getAttribute('aria-label')),labels[i]+' › 岬');
    assert.equal(rendered(await target.innerText()),labels[i]+'岬');
    await target.click();
  }
  await input.press('Escape');
  const rows=page.locator('.related-list li');
  for(const [i,id] of ids.entries()){
    const row=rows.nth(i);
    assert.equal(await row.getAttribute('data-related-id'),id);
    assert.equal(rendered(await row.locator('.related-label small').innerText()),labels[i]);
    assert.deepEqual((await row.locator('button').evaluateAll(items=>items.map(b=>b.getAttribute('aria-label')))).map(rendered),
      ['を上へ','を下へ','との関連を解除'].map(suffix=>labels[i]+' › 岬'+suffix));
  }
  await page.getByRole('button',{name:'下書きを保存',exact:true}).click();
  await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
  assert.deepEqual(JSON.parse((await get(tip)).draft.details.relatedTipIds),ids);
  const panel=page.locator('aside.reference-pane');
  await panel.locator('input[type=search]').fill('岬');
  await panel.locator('.reference-count').getByText('7 / 7',{exact:true}).waitFor();
  for(const [i,id] of ids.entries()){
    const button=panel.locator('[data-reference="tip:'+id+'"]');
    assert.equal(rendered(await button.getAttribute('aria-label')),'設定：岬 - '+labels[i]);
    assert.equal(rendered(await button.locator('.reference-parent').innerText()),labels[i]);
  }
}));

test('C01-6 display collisions: etymology languages agree on new and existing words',()=>fixture(async({create,page,series,root,ready})=>{
  const ids=await namedSiblings(create,'language',series);
  const word=await create('word',ids[0],'sky','',{meanings:'[]'});
  await page.setViewportSize({width:390,height:844});
  for(const path of ['/create/word/'+ids[0],'/dictionaries/words/'+word+'/edit']){
    await page.goto(root+path);await ready(page);
    if(path.endsWith('/edit'))await page.getByRole('button',{name:'意味を追加'}).first().click();
    await page.getByRole('button',{name:/語源を追加$/}).first().click();
    const select=page.locator('.word-origin select');
    await select.selectOption(ids[2]);
    assert.deepEqual((await select.locator('option').allTextContents()).slice(1).map(rendered),labels);
    assert.equal(await select.inputValue(),ids[2]);
    assert.equal(rendered(await select.locator(':checked').innerText()),labels[2]);
    await page.locator('.word-origin .full-selection').getByText(labels[2],{exact:true}).waitFor();
  }
}));

test('R2 related settings keep saved names across filtering, selection, reordering and removal',()=>fixture(async({create,page,series,root,get})=>{
  const left=await create('category',series,'場所'),right=await create('category',series,'場所');
  const source=await create('tip',left,'港'),peer=await create('tip',left,'港');
  const one=await create('tip',left,'白い塔'),two=await create('tip',left,'白い塔');
  const other=await create('tip',right,'白い塔');
  const choices=page.locator('.related-add');
  const input=choices.getByRole('combobox');
  const option=name=>choices.getByRole('option',{name,exact:true});
  const a='場所 (#1) › 白い塔 (#3)',b='場所 (#1) › 白い塔 (#4)',c='場所 (#2) › 白い塔';
  for(const path of ['/create/tip/'+left,'/settings/tips/'+source+'/edit']){
    await page.goto(root+path);
    await input.fill('白い塔');
    assert.equal(await choices.getByRole('option').count(),3);
    for(const [id,name] of [[one,a],[two,b],[other,c]]){
      assert.equal(await option(name).getAttribute('data-candidate-id'),id);
      assert.equal(await option(name).textContent(),name.replace(' › ',''));
    }
  }
  await input.fill('港');
  assert.equal(await choices.getByRole('option').count(),1);
  assert.equal(await option('場所 (#1) › 港 (#2)').getAttribute('data-candidate-id'),peer);
  await input.fill('白い塔 (#3)');
  await input.press('Enter');
  assert.equal(await option(a).count(),0);
  await option(b).click();
  await option(c).click();
  await input.press('Escape');
  const rows=page.locator('.related-list li');
  const action=name=>rows.getByRole('button',{name,exact:true});
  const ids=()=>rows.evaluateAll(items=>items.map(item=>item.dataset.relatedId));
  assert.deepEqual(await ids(),[one,two,other]);
  assert.deepEqual(await rows.locator('.related-label small').allTextContents(),['場所 (#1)','場所 (#1)','場所 (#2)']);
  assert.deepEqual(await rows.locator('.related-label span').allTextContents(),['白い塔 (#3)','白い塔 (#4)','白い塔']);
  await action(a+'を下へ').click();
  assert.deepEqual(await ids(),[two,one,other]);
  await action(c+'を上へ').click();
  await action(a+'との関連を解除').click();
  assert.deepEqual(await ids(),[two,other]);
  await input.fill('白い塔');
  assert.equal(await option(a).getAttribute('data-candidate-id'),one);
  await input.press('Escape');
  await page.getByRole('button',{name:'下書きを保存',exact:true}).click();
  await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
  assert.deepEqual(JSON.parse((await get(source)).draft.details.relatedTipIds),[two,other]);
  assert.ok(await action(b+'との関連を解除').isVisible());
}));

test('R5 setting and note reloads are distinct from reloading tag suggestions in both languages',()=>fixture(async({create,page,series,root,author,base})=>{
  const category=await create('category',series,'場所');
  const tip=await create('tip',category,'塔');
  for(const locale of ['ja','en']){
    const en=locale==='en';
    await author.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
    for(const memo of [false,true]){
      await page.goto(root+(memo?'/memos':'/settings/tips/'+tip+'/edit'));
      if(memo)await page.getByRole('button',{name:en?'New note':'新規メモ'}).click();
      const tagReload=page.locator('.tag-add button');
      await tagReload.waitFor();
      const mainReload=page.locator(memo?'.memo-editor > .heading-actions':'.page-title');
      const name=memo?(en?'Reload notes':'メモを再読込'):(en?'Reload setting':'設定を再読込');
      assert.equal(await mainReload.getByRole('button',{name,exact:true}).count(),1);
      assert.equal(await page.getByRole('button',{name:en?'Reload tag suggestions':'タグ候補を再読込',exact:true}).count(),1);
      assert.equal(await tagReload.innerText(),en?'Reload':'再読込');
    }
  }
}));
