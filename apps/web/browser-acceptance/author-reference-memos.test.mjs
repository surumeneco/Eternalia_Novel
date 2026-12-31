import { chooseCandidate,candidateIds } from './candidate-search.mjs';
/** Series-scoped private references on all four actual author editors (G12). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback acceptance only');

test('G12: private same-series memo reference works in chapter, Tip, word and event editors without a write', { timeout: 120_000 }, async () => {
  const browser = await chromium.launch({headless:true});
  const author = await browser.newContext({ viewport:{width:1280,height:900} });
  await author.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const anonymous = await browser.newContext();
  const created = [];
  const token = randomUUID();
  const body = 'memo-reference-' + token;
  const scope = id => base + '/api/admin/series/' + id + '/memos';
  try {
    for (const [series, suffix] of [[fixture.seriesA,'a'],[fixture.seriesB,'b']]) {
      const response = await author.request.post(scope(series), {headers:{Origin:base}, data:{title:'private-'+suffix+'-'+token,body,tags:[]}});
      assert.equal(response.status(),201,await response.text());
      created.push([series,await response.json()]);
    }
    const own = created[0][1], other = created[1][1];
    assert.equal((await anonymous.request.get(scope(fixture.seriesA))).status(),401);
    assert.equal((await anonymous.request.get(base+'/api/public/items/'+own.id)).status(),404);
    const routes = [['stories/chapters',fixture.chapter],['settings/tips',fixture.tip],['dictionaries/words',fixture.word],['timeline/events',fixture.event]];
    for (const [group,id] of routes) {
      const page = await author.newPage();
      const writes=[];
      page.on('request', req => {if(new URL(req.url()).pathname.startsWith('/api/admin/')&&!['GET','HEAD','OPTIONS'].includes(req.method())) writes.push(req.method()+' '+req.url());});
      try {
        const response = await page.goto(base+'/admin/series/'+fixture.seriesA+'/'+group+'/'+id+'/edit');
        assert.equal(response.status(),200,group);
        const panel=page.locator('.author-reference');
        await panel.waitFor({state:'attached'});
        const title=page.locator('.studio-editor form input[data-field="title"]').first();
        const original=await title.inputValue();
        const expected=group==='stories/chapters'?original:original+' ref';
        if(expected!==original) await title.fill(expected);
        if(await panel.locator('.reference-trigger').isVisible())await panel.locator('.reference-trigger').click();
        await panel.locator('select').selectOption('memo');
        await panel.locator('input[type="search"]').fill(body);
        const button=panel.getByRole('button').filter({hasText:own.title});
        await button.waitFor();
        assert.equal(await panel.getByRole('button').filter({hasText:other.title}).count(),0,group+' other series');
        await button.click();
        assert.equal(await panel.locator('.reference-body').innerText(),body);
        assert.equal(await panel.getByText('作者専用の保存済みメモ（非公開）',{exact:true}).count(),1);
        assert.equal(await panel.locator('[data-state=private]').evaluate(el=>getComputedStyle(el).color),'rgb(255, 186, 140)');
        assert.equal(await title.inputValue(),expected,group+' input retained');
        assert.deepEqual(writes,[],group+' must not write when referencing');
        if(await panel.locator('.reference-close').isVisible())await panel.locator('.reference-close').click();
        if(expected!==original) await title.fill(original);
      } finally {await page.close();}
    }
  } finally {
    for(const [series,memo] of created){
      const response=await author.request.delete(scope(series)+'/'+memo.id,{headers:{Origin:base},data:{expectedRevision:memo.revision}});
      assert.ok(response.ok(),await response.text());
    }
    await browser.close();
  }
});

test('W09: category and Tip keep the right parent, references preserve input and prose uses ruby without chapter paging', {timeout:90000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,browser,author,anon,create,publish,ready,get}=await openFixture();
  try {
    const series=await create('series',null,'panel-'+randomUUID());
    const category=await create('category',series,'人物');
    await create('category',series,'地理');
    const tip=await create('tip',category,'旅人','前[[page]]後');
    const section=await create('tipSection',tip,'生涯','｜故郷《こきょう》');
    const pos=randomUUID();
    const language=await create('language',series,'言語','',{wordClasses:JSON.stringify([{id:pos,name:'名詞'}])});
    const definition='  ｜旅人《たびびと》[[page]]  ';
    const word=await create('word',language,'traveller','',{meanings:JSON.stringify([{id:randomUUID(),partOfSpeechId:pos,definition,etymologies:[]}])});
    for(const id of [series,category,tip,language,word])await publish(id);
    const root='/admin/series/'+series, createPath=root+'/create/tip/'+category;
    const page=await author.newPage(),reader=await anon.newPage();
    page.setDefaultTimeout(6000);reader.setDefaultTimeout(6000);
    const path='/series/'+series+'/settings/'+category;
    await reader.goto(base+path);await ready(reader);
    assert.equal(await reader.locator('.author-create-link').count(),0);
    assert.equal(await reader.locator('.rich-page').count(),0);
    await reader.goto(base+path+'/'+tip);await ready(reader);
    assert.equal(await reader.locator('.rich-page').count(),1);
    assert.equal(await reader.locator('.rich-body').first().textContent(),'前[[page]]後');
    await reader.goto(base+'/jump/'+word);
    assert.equal(await reader.locator('.meaning-definition ruby rt').innerText(),'たびびと');
    assert.equal(await reader.locator('.meaning-definition').textContent(),'  旅人たびびと[[page]]  ');
    for(const route of [path,root+'/settings/categories/'+category+'/edit',root+'/settings/tips/'+tip+'/edit']){
      await page.goto(base+route);await ready(page);
      await page.locator('main a[href="'+createPath+'"]').click();
      await page.waitForURL(base+createPath);
      await page.locator('form.create-form').waitFor();
      assert.match(await page.locator('main .topic-path').innerText(),/人物/);
    }
    const original=await get(section);
    for(const width of [390,1280]){
      await page.setViewportSize({width,height:820});
      await page.goto(base+root+'/settings/tips/'+tip+'/edit?section='+section);await ready(page);
      const panel=page.locator('.author-reference'),field=page.locator('.tip-section-list .section-draft textarea');
      await panel.waitFor({state:'attached'});
      await panel.locator(width>960?'aside.reference-pane':'.reference-trigger').waitFor();
      await field.fill('未保存の原稿');
      if(await panel.locator('.reference-trigger').isVisible())await panel.locator('.reference-trigger').click();
      await panel.locator('select').selectOption('word');
      await panel.getByRole('button',{name:/traveller/}).click();
      await panel.locator('.meaning-definition ruby rt').waitFor();
      assert.equal(await panel.locator('.meaning-definition ruby rt').innerText(),'たびびと');
      const a=await panel.locator('.reference-pane').boundingBox(),b=await field.boundingBox();
      if(width>1000){
        const editor=await page.locator('.editor-layout > .stone-panel').boundingBox();
        assert.ok(a.x>=editor.x+editor.width-1 && a.x>=b.x+b.width-1);
        assert.equal(await page.locator('.studio-editor .author-reference').count(),0);
        assert.equal(await panel.locator('.reference-content').evaluate(el=>getComputedStyle(el).overflowY),'auto');
      }
      else assert.ok(a.width<width&&a.x>0&&a.height<=820);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      if(width<=960)await panel.locator('.reference-close').click();
      assert.equal(await field.inputValue(),'未保存の原稿');
      assert.deepEqual(await get(section),original);
      await field.fill(original.draft.body);
    }
  } finally {await browser.close();}
});

test('W09 ST-02/PB-14: inline section drafts save independently of the parent and survive revision conflicts', {timeout:60000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,browser,author,anon,create,publish,ready,get,request}=await openFixture();
  try {
    const series=await create('series',null,'inline-'+randomUUID());
    const category=await create('category',series,'人物');
    const tip=await create('tip',category,'旅人','概要');
    const section=await create('tipSection',tip,'生涯','公開中の本文');
    const sibling=await create('tipSection',tip,'持ち物','古い本');
    for(const id of [series,category,tip,section])await publish(id);
    const path=base+'/admin/series/'+series+'/settings/tips/'+tip+'/edit';
    const before=await get(tip),other=await get(sibling),initial=await get(section);
    const page=await author.newPage();page.setDefaultTimeout(5000);
    await page.setViewportSize({width:390,height:820});
    await page.goto(path);await ready(page);
    const form=page.locator('.studio-editor > form');
    const parent=form.locator('textarea[data-field="body"]').first();
    await parent.fill('親の未保存の概要');
    const sections=form.locator('.tip-section-list');
    await sections.locator('li').filter({hasText:'生涯'}).locator('.child-name').click();
    const draft=sections.locator('.section-draft');
    const body=draft.locator('textarea'),save=draft.getByRole('button',{name:'この項目を保存',exact:true});
    assert.equal(await body.inputValue(),initial.draft.body);
    await body.fill('項目の未保存の本文');
    await sections.locator('li').filter({hasText:'持ち物'}).locator('.child-name').click();
    await page.locator('dialog[open]').getByRole('button',{name:'キャンセル',exact:true}).click();
    assert.equal(await body.inputValue(),'項目の未保存の本文');
    await save.click();await draft.getByRole('status').filter({hasText:'項目を保存しました'}).waitFor();
    assert.equal(await parent.inputValue(),'親の未保存の概要');
    assert.deepEqual(await get(tip),before);
    assert.deepEqual(await get(sibling),other);
    const changed=await get(section);
    assert.equal(changed.draft.body,'項目の未保存の本文');
    assert.equal(changed.revision,initial.revision+1);
    assert.deepEqual(changed.published,initial.published);
    assert.equal((await (await anon.request.get(base+'/api/public/items/'+section)).json()).content.body,'公開中の本文');
    await body.fill('項目はまだ保存しない');
    await form.getByRole('button',{name:'下書きを保存',exact:true}).click();
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
    assert.equal((await get(tip)).draft.body,'親の未保存の概要');
    assert.deepEqual(await get(section),changed);
    assert.equal(await body.inputValue(),'項目はまだ保存しない');
    await request('PATCH','/api/admin/nodes/'+section,{expectedRevision:changed.revision,content:{...changed.draft,body:'別画面の本文'}});
    await save.click();await draft.getByRole('alert').waitFor();
    assert.equal(await body.inputValue(),'項目はまだ保存しない');
    assert.equal((await get(section)).draft.body,'別画面の本文');
    await page.locator('.add-category-tip').click();
    await page.locator('dialog[open]').getByRole('button',{name:'キャンセル',exact:true}).click();
    assert.equal(await body.inputValue(),'項目はまだ保存しない');
    await sections.getByRole('button',{name:'設定項目を追加',exact:true}).click();
    await page.locator('dialog[open] button.dialog-confirm').click();
    await draft.locator('input').fill('出会い');await body.fill('新規の本文');
    await save.click();await sections.getByRole('button',{name:'出会い',exact:true}).waitFor();
    const added=(await request('GET','/api/admin/nodes')).filter(n=>n.parentId===tip&&n.draft.title==='出会い');
    assert.equal(added.length,1);
    assert.equal(added[0].published,null);
    assert.equal(added[0].draft.body,'新規の本文');
    assert.equal(added[0].order>other.order,true);
    assert.equal(page.url(),path);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  } finally {await browser.close();}
});

test('R3: saved positions distinguish reference targets and parents before filtering and after returning', async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,author,browser,request,create,ready}=await openFixture();
  try {
    const series=await create('series',null,'reference-'+randomUUID());
    const left=await create('category',series,'場所'),right=await create('category',series,'場所');
    const source=await create('tip',left,'開いている設定');
    await create('tip',left,'港');
    const one=await create('tip',left,'白い塔','入口'),two=await create('tip',left,'白い塔','頂上');
    const other=await create('tip',right,'白い塔','対岸');
    const root='/api/admin/series/'+series+'/references';
    // A lone hit still has its original numbers. Neither the edited item nor a
    // matching body may affect the unfiltered set of equal sibling titles.
    const single=await request('GET',root+'?'+new URLSearchParams({kind:'tip',q:'頂上',excludeId:one}));
    assert.deepEqual(single,[{id:two,kind:'tip',title:'白い塔',parentLabel:'場所',position:4,parentPosition:1}]);
    const page=await author.newPage();page.setDefaultTimeout(6000);
    await page.goto(base+'/admin/series/'+series+'/settings/tips/'+source+'/edit');await ready(page);
    const panel=page.locator('aside.reference-pane');
    const search=panel.locator('input[type=search]');
    await search.fill('白い塔');
    await panel.locator('.reference-count').getByText('3 / 3',{exact:true}).waitFor();
    for(const [id,name,parent] of [[one,'白い塔 (#3)','場所 (#1)'],[two,'白い塔 (#4)','場所 (#1)'],[other,'白い塔','場所 (#2)']]){
      const item=panel.getByRole('button',{name:'設定：'+name+' - '+parent,exact:true});
      assert.equal(await item.getAttribute('data-reference'),'tip:'+id);
      assert.equal((await item.innerText()).replace(/\s+/g,' ').trim(),'設定：'+name+' '+parent);
    }
    const target=panel.getByRole('button',{name:'設定：白い塔 (#4) - 場所 (#1)',exact:true});
    await target.click();
    assert.equal(await panel.locator('.reference-body').innerText(),'頂上');
    assert.equal(await panel.locator('.reference-detail h4').innerText(),'白い塔 (#4)');
    await panel.locator('.reference-detail').getByText('場所 (#1)',{exact:true}).waitFor();
    await panel.locator('.reference-back').click();
    assert.equal(await search.inputValue(),'白い塔');
    assert.ok(await target.evaluate(el=>document.activeElement===el));
  }finally{await browser.close();}
});

test('W09: reference results after the first hundred stay reachable, scoped and read-only', {timeout:90000}, async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,author,anon,browser,request,create,ready}=await openFixture();
  try {
    const series=await create('series',null,'page-'+randomUUID());
    const category=await create('category',series,'資料');
    const tip=await create('tip',category,'開いている設定');
    const title='同じ題名';
    const root='/api/admin/series/'+series;
    const ids={tip:[],memo:[]};
    for(let i=0;i<101;i++){
      const body='秘密の本文 '+i;
      ids.tip.push(await create('tip',category,title,body));
      ids.memo.push((await request('POST',root+'/memos',{title,body,tags:[]})).id);
    }
    const search=(kind,offset)=>root+'/references?kind='+kind+'&q='+encodeURIComponent(title)+'&offset='+offset;
    assert.equal((await anon.request.get(base+search('memo',100))).status(),401);
    for(const kind of ['tip','memo']){
      const first=await author.request.get(base+search(kind,0));
      assert.equal(first.headers()['x-total-count'],'101');
      const a=await first.json(),b=await request('GET',search(kind,100));
      assert.equal(a.length,100);assert.equal(b.length,1);
      const saved=kind==='tip' ? [tip,...ids.tip] : (await request('GET',root+'/memos')).map(m=>m.id);
      assert.deepEqual([...a,...b].map(row=>row.id),ids[kind].sort());
      for(const row of [...a,...b])assert.equal(row.position,saved.indexOf(row.id)+1);
      assert.ok(!JSON.stringify([...a,...b]).includes('秘密の本文'));
      assert.deepEqual(await request('GET',search(kind,101)),[]);
    }
    for(const bad of ['-1','1.2','1&offset=1','10000000000000000000'])
      assert.equal((await author.request.get(base+search('tip',bad))).status(),400);
    const page=await author.newPage();page.setDefaultTimeout(6000);
    await page.goto(base+'/admin/series/'+series+'/settings/tips/'+tip+'/edit');await ready(page);
    const body=page.locator('.studio-editor form textarea[rows="14"]');
    await body.fill('執筆中');
    const panel=page.locator('.author-reference');
    if(await panel.locator('.reference-trigger').isVisible())await panel.locator('.reference-trigger').click();
    const input=panel.locator('input[type=search]');
    await input.fill(title);
    await panel.locator('.reference-count').getByText('200 / 202',{exact:true}).waitFor();
    await panel.locator('.reference-more').click();
    await panel.locator('.reference-count').getByText('202 / 202',{exact:true}).waitFor();
    const rows=panel.locator('.reference-list button');
    assert.equal(await rows.count(),202);
    const names=new Map(await rows.evaluateAll(buttons=>buttons.map(b=>[b.dataset.reference,b.getAttribute('aria-label')])));
    assert.equal(new Set(names.values()).size,202,'same-title targets on both pages remain distinct');
    const scrollTop=()=>panel.locator('.reference-content').evaluate(el=>el.scrollTop);
    await rows.last().scrollIntoViewIfNeeded();
    const before=await scrollTop();
    assert.ok(before>0);
    await rows.last().click();
    await panel.locator('.reference-body').filter({hasText:'秘密の本文'}).waitFor();
    await panel.locator('.reference-back').click();
    assert.equal(await scrollTop(),before);
    assert.ok(await rows.last().evaluate(el=>document.activeElement===el));
    await input.fill('秘密の本文 100');
    await panel.locator('.reference-count').getByText('2 / 2',{exact:true}).waitFor();
    assert.equal(await rows.count(),2);
    for(const row of await rows.all()){
      assert.equal(await row.getAttribute('aria-label'),names.get(await row.getAttribute('data-reference')));
    }
    assert.equal(await panel.locator('.reference-more').count(),0);
    assert.equal(await body.inputValue(),'執筆中');
  }finally{await browser.close();}
});

test('W09: filter related settings by category or title without losing link order', {timeout:60000},async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,author,browser,create,get,ready}=await openFixture();
  try {
    const series=await create('series',null,'relation-'+randomUUID());
    const region=await create('category',series,'地理'),people=await create('category',series,'人物');
    const source=await create('tip',region,'村'),town=await create('tip',region,'Harbor'),person=await create('tip',people,'旅人');
    const page=await author.newPage();page.setDefaultTimeout(5000);
    await page.goto(base+'/admin/series/'+series+'/settings/tips/'+source+'/edit');await ready(page);
    const form=page.locator('.studio-editor > form'),field=form.locator('.related-add');
    const search=field.getByRole('combobox');
    await search.fill('　人物　');
    assert.equal(await field.getByRole('option').getAttribute('data-candidate-id'),person);
    await search.press('Enter');
    assert.deepEqual(await candidateIds(field),[town]);
    assert.equal((await get(source)).revision,1);
    assert.equal(await form.locator('.related-list li').count(),1);
    await search.fill('HARB');assert.deepEqual(await candidateIds(field),[town]);
    await chooseCandidate(field,town);
    assert.deepEqual(await candidateIds(field),[]);
    await form.locator('.related-list li').first().getByRole('button',{name:/との関連を解除$/}).click();
    assert.deepEqual(await candidateIds(field),[person]);
    await chooseCandidate(field,person);
    assert.deepEqual(await form.locator('.related-label span').allTextContents(),['Harbor','旅人']);
    await form.locator('.related-list li').last().getByRole('button',{name:/を上へ$/}).click();
    await form.getByRole('button',{name:'下書きを保存',exact:true}).click();
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
    assert.deepEqual(JSON.parse((await get(source)).draft.details.relatedTipIds),[person,town]);
    assert.equal((await get(person)).revision,1);
  }finally{await browser.close();}
});
test('C29/34: nested settings and grammar save, order, schedule, hide and delete without replacing parent input',{timeout:115000},async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const browser=await chromium.launch({headless:true});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();page.setDefaultTimeout(12000);
    const name=randomUUID().slice(0,6);
    async function create(kind,parentId,title){
      const r=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{kind,parentId,content:{title,body:'original',details:{}}}});
      assert.ok(r.ok(),await r.text());return (await r.json()).id;
    }
    const nodes=async()=>await (await ctx.request.get(base+'/api/admin/nodes')).json();
    const s=await create('series',null,'series-'+name),cat=await create('category',s,'category-'+name);
    const confirm=()=>page.locator('dialog[open] .dialog-confirm').click();
    for(const kind of ['tip','language']){
      const parent=await create(kind,kind==='tip'?cat:s,kind+'-'+name);
      const first=await create(kind==='tip'?'tipSection':'grammar',parent,'first');
      const path=base+'/admin/series/'+s+(kind==='tip'?'/settings/tips/':'/dictionaries/languages/')+parent+'/edit';
      await page.goto(path);
      const list=page.locator(kind==='tip'?'.tip-section-list':'.language-grammar-list');
      const input=page.locator('.studio-editor form input[data-field=title]').first();
      await input.fill('keep-'+name);
      await list.locator('.child-end').click();
      const editor=list.locator('.section-draft');
      await editor.locator('[data-field=title]').fill('second');
      await editor.locator('textarea').fill('child-body');
      await editor.locator('.action-primary').click();
      const row=list.locator('li').filter({has:page.locator('.child-name',{hasText:'second'})});
      await row.waitFor();
      const id=await row.getAttribute('data-child');
      const read=async()=> (await nodes()).find(n=>n.id===id);
      assert.equal((await read()).draft.body,'child-body');
      await row.locator('.adjacent-order-actions button').first().click();await confirm();
      await list.getByText('順序を反映しました。').waitFor();
      assert.equal(await list.locator('li').first().getAttribute('data-child'),id);
      assert.ok((await read()).order<(await nodes()).find(n=>n.id===first).order);
      await editor.locator('button:has(.bi-calendar-plus)').click();
      await editor.locator('.jst-field input[type=text]').fill('2099-03-05 08:10:11');
      const checkTarget=async()=>{
        const details=page.locator('dialog[open] .dialog-targets');
        const text=await details.innerText();
        assert.ok(text.includes(kind+'-'+name)&&text.includes(kind==='tip'?'設定項目':'文法')&&text.includes('second'),text);
        assert.equal(await details.locator('.bi-chevron-right').count(),kind==='tip'?2:1);
        return text;
      };
      await editor.getByRole('button',{name:'公開予約'}).click();
      assert.ok((await checkTarget()).includes('2099-03-05 08:10:11 JST'));
      await confirm();
      await list.getByText('公開を予約しました。').waitFor();
      assert.equal((await read()).publicSince,Date.parse('2099-03-05T08:10:11+09:00'));
      await editor.getByRole('button',{name:'非公開にする'}).click();await confirm();
      await list.getByText('非公開にしました。').waitFor();
      await row.locator('.child-row button:has(.bi-trash3)').click();
      await checkTarget();await confirm();
      await row.waitFor({state:'detached'});
      assert.equal(await read(),undefined);
      assert.equal(await input.inputValue(),'keep-'+name);
      assert.equal((await nodes()).find(n=>n.id===parent).draft.title,kind+'-'+name);
      assert.equal(page.url(),path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await input.fill(kind+'-'+name);
    }
  }finally{await browser.close();}
});

test('C25/27: mobile chapter reference restores selection, scroll and query after all dismissal paths', { timeout:90000 }, async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({hasTouch:true,viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    const chapter=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{
      kind:'chapter',parentId:fixture.part,content:{title:'資料参照と原稿の位置',body:'本文の途中です\n'.repeat(100),details:{}},
    }});
    assert.equal(chapter.status(),201);
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+(await chapter.json()).id+'/edit');
    const text=page.locator('textarea.manuscript-body');
    const trigger=page.locator('.reference-trigger'), dialog=page.locator('dialog.reference-pane');
    const query=dialog.locator('input[type=search]');
    await text.waitFor();
    const swipe=async(a,b)=>page.evaluate(([a,b])=>{
      const send=(type,x)=>{
        const target=document.querySelector('dialog[open]')??document.body;
        const contact=new Touch({identifier:1,target,clientX:x,clientY:160});
        target.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchstart'?[contact]:[],changedTouches:[contact]}));
      };
      send('touchstart',a);
      // The touch itself can collapse the original selection before touchend.
      if(a>b){
        const field=document.querySelector('textarea.manuscript-body');
        field.setSelectionRange(0,0);
        field.scrollTop=field.scrollLeft=0;
        field.blur();
      }
      send('touchend',b);
    },[a,b]);
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});
      await trigger.waitFor();
      const title=page.locator('.studio-editor form input[data-field=title]');
      const gap=(await text.boundingBox()).y-(await title.boundingBox()).y-(await title.boundingBox()).height;
      assert.ok(gap>=0&&gap<260,'only the chapter controls separate title and body: '+gap);
      assert.deepEqual(await trigger.evaluate(el=>{
        const style=getComputedStyle(el);
        return [style.position,style.backgroundColor,style.color];
      }),['fixed','rgb(127, 223, 255)','rgb(0, 28, 38)']);
      await text.evaluate(el=>{el.focus();el.setSelectionRange(1,4,'backward');el.scrollIntoView({block:'center',behavior:'instant'});});
      const state=()=>text.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd,window.scrollY,document.activeElement===el,el.selectionDirection,el.scrollTop,el.scrollLeft]);
      const prior=await state();
      assert.ok(prior[4]);
      for(const method of ['escape','query-escape','button','backdrop','swipe']){
        if(method==='swipe')await swipe(width-8,40);else await trigger.tap();
        await dialog.waitFor();
        if(method==='escape')await query.fill('visible-setting');
        assert.equal(await query.inputValue(),'visible-setting');
        if(method==='escape'){
          const result=dialog.locator('.reference-list button').first();
          await result.click();
          await dialog.locator('.reference-detail').waitFor();
          await dialog.locator('.reference-back').click();
          assert.ok(await result.evaluate(el=>document.activeElement===el));
          await page.keyboard.press('Escape');
        }else if(method==='query-escape'){
          await query.focus();
          await query.dispatchEvent('keydown',{key:'Escape',isComposing:true});
          assert.ok(await dialog.isVisible());
          await query.press('Escape');
          assert.ok(!await dialog.isVisible(),'Escape must close in one stroke without clearing the query');
        }else if(method==='button')await dialog.locator('.reference-close').tap();
        else if(method==='backdrop')await page.touchscreen.tap(3,200);
        else await swipe(55,width-12);
        await dialog.waitFor({state:'hidden'});
        assert.deepEqual(await state(),prior,width+'px '+method);
      }
      await text.evaluate(el=>{el.setSelectionRange(241,244,'backward');el.scrollTop=800;});
      const scrolled=await state();
      assert.ok(scrolled[6]>0);
      await swipe(width-8,40);
      await dialog.waitFor();
      await swipe(55,width-12);
      await dialog.waitFor({state:'hidden'});
      assert.deepEqual(await state(),scrolled,width+'px scrolled manuscript');
    }
  }finally{await browser.close();}
});

test('UI review 04/09: the English reference heading clears the measured header and results name their parent', async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({viewport:{width:1101,height:700}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'},
      {name:'eternalia-ui-language',value:'en',url:base}]);
    const page=await ctx.newPage();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/stories/chapters/'+fixture.chapter+'/edit');
    await page.locator('html[lang=en] aside.reference-pane h3').waitFor();
    for(const [width,size] of [[1101,100],[1120,100],[1280,100],[1101,125],[1120,125]]){
      await page.setViewportSize({width,height:700});
      await page.evaluate(size=>{document.documentElement.style.fontSize=size+'%';},size);
      await page.evaluate(()=>window.scrollTo({top:425,behavior:'instant'}));
      await page.waitForFunction(()=>Math.abs(parseFloat(document.documentElement.style.getPropertyValue('--header-height'))-document.querySelector('.site-header').getBoundingClientRect().height)<1);
      const metrics=await page.locator('aside.reference-pane').evaluate(pane=>{
        const header=document.querySelector('.site-header').getBoundingClientRect();
        const r=pane.getBoundingClientRect(),h=pane.querySelector('h3').getBoundingClientRect();
        return {gap:r.top-header.bottom,height:r.height,available:window.innerHeight-header.bottom,
          hit:pane.contains(document.elementFromPoint(h.left+2,h.top+1))};
      });
      assert.ok(metrics.gap>=-1&&metrics.hit&&metrics.height<=metrics.available+1,width+'px '+JSON.stringify(metrics));
    }
    const result=page.locator('.reference-list button').filter({has:page.locator('.reference-parent')}).first();
    const parent=await result.locator('.reference-parent').innerText();
    assert.ok(parent.length>0);
    assert.ok(await page.locator('.reference-list').getByRole('button',{name:parent}).count());
  }finally{await browser.close();}
});
