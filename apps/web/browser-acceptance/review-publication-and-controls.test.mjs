import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {randomUUID} from 'node:crypto';

async function author(run){
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch();
  try{
    const ctx=await browser.newContext({locale:'ja-JP'});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    page.setDefaultTimeout(12000);
    const goto=async(path,series=f.seriesA)=>{
      await page.goto(base+'/admin/series/'+series+path);
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    };
    const post=async(path,data)=>{
      const r=await ctx.request.post(base+'/api/admin/'+path,{headers:{Origin:base},data});
      assert.ok(r.ok(),await r.text());return r.json();
    };
    await run({ctx,page,goto,f,base,post});
  }finally{await browser.close();}
}
const style=(el,key)=>el.evaluate((e,k)=>getComputedStyle(e)[k],key);

test('C01/19: setting creation stays solid at the far right after delete, inline additions stay outlined', {timeout:60000},()=>author(async({page,goto,f,base,post})=>{
  const category=await post('nodes',{kind:'category',parentId:f.seriesA,content:{title:randomUUID(),body:'',
    details:{presets:JSON.stringify([{title:'地名',body:''}])}}});
  const tip=await post('nodes',{kind:'tip',parentId:f.category,content:{title:randomUUID(),body:'',details:{}}});
  const title=page.locator('.page-title');
  const add=title.getByRole('link',{name:/このカテゴリに設定を追加$/});
  const path=id=>'/admin/series/'+f.seriesA+'/create/tip/'+id;
  const transparent='rgba(0, 0, 0, 0)';
  await page.goto(base+'/series/'+f.seriesA+'/settings/'+f.category);
  await add.waitFor();
  assert.equal(await add.getAttribute('href'),path(f.category));
  const background=await style(add,'backgroundColor');
  assert.notEqual(background,transparent);
  for(const [group,id,parent,deletable,collection] of [
    ['categories',category.id,category.id,true,'.presets-editor'],
    ['tips',tip.id,f.category,true],
    ['categories',f.category,f.category,false],
    ['tips',f.tip,f.category,false,'.tip-section-list'],
  ]){
    await goto('/settings/'+group+'/'+id+'/edit');
    await add.waitFor();
    assert.equal(await add.getAttribute('href'),path(parent));
    if(collection){
      const inline=page.locator(collection+' button:has(.bi-plus-square)');
      await inline.nth(1).waitFor();
      assert.deepEqual(await inline.evaluateAll(xs=>xs.map(x=>getComputedStyle(x).backgroundColor)),[transparent,transparent]);
    }
    for(const width of [320,390,1366]){
      await page.setViewportSize({width,height:844});
      const layout=await title.evaluate(header=>{
        const create=header.querySelector('.add-category-tip');
        const remove=header.querySelector('button:has(.bi-trash3)');
        const box=create.getBoundingClientRect();
        return {
          background:getComputedStyle(create).backgroundColor,
          reloadNearTitle:!!header.querySelector('.title-copy button:has(.bi-arrow-clockwise)'),
          hasDelete:!!remove,
          deleteBefore:!remove||remove.getBoundingClientRect().right<=box.left,
          rightmost:Math.abs(box.right-header.getBoundingClientRect().right)<1&&box.right<=innerWidth,
        };
      });
      assert.deepEqual(layout,{background,reloadNearTitle:true,hasDelete:deletable,deleteBefore:true,rightmost:true},group+' '+width);
    }
  }
}));

test('C01/16/23/24: names, status colours, visible controls and date summaries', {timeout:100000},()=>author(async({page,ctx,goto,f,base})=>{
  for(const [locale,width] of [['ja',1366],['en',1920],['en',1366],['en',1101],['en',769],['ja',390],['ja',320]]){
    await ctx.addCookies([{name:'eternalia-ui-language',value:locale,url:base}]);
    await page.setViewportSize({width,height:844});
    await goto('/publication');
    const table=page.locator('.publication-table-scroller');
    const row=page.locator('[data-publication="'+f.volume+'"]');
    await row.waitFor();
    await page.evaluate(()=>document.fonts.ready);
    const overflows=()=>table.evaluate(e=>{
      const box=e.getBoundingClientRect();
      const left=Math.max(box.left,0),right=Math.min(box.right,document.documentElement.clientWidth);
      if(e.scrollLeft!==0)return ['initial scrollLeft='+e.scrollLeft];
      return [...e.querySelectorAll('a,button,summary,input')].filter(b=>{
        const r=b.getBoundingClientRect();
        return r.width>0&&(r.left<left-1||r.right>right+1);
      }).map(b=>b.outerHTML.slice(0,80));
    });
    assert.deepEqual(await overflows(),[],locale+' '+width);
    for(const field of [row.locator('a'),row.locator('.publication-actions button').first(),row.locator('summary')]){
      assert.ok((await field.getAttribute('aria-label'))?.includes(f.prefix+'-book-A'));
    }
    assert.equal(await style(row.locator('.publication-own span').first(),'color'),'rgb(127, 223, 255)');
    assert.equal(await style(row.locator('.publication-effective-status span').first(),'color'),'rgb(127, 223, 255)');
    assert.equal(await style(page.locator('[data-publication="'+f.hiddenCategory+'"] .publication-own span').first(),'color'),'rgb(255, 186, 140)');
    assert.equal(await style(page.locator('[data-publication="'+f.unpublishedTip+'"] .publication-own span').first(),'color'),'rgb(204, 204, 204)');
    assert.equal(await style(row.locator('button:has(.bi-ban)'),'color'),'rgb(255, 153, 186)');
    const edit=await row.locator('.publication-name').evaluate(e=>{
      const label=e.querySelector('h2').getBoundingClientRect(),link=e.querySelector('a').getBoundingClientRect();
      return {gap:link.left-label.right,width:link.width,height:link.height};
    });
    assert.deepEqual(edit,{gap:6,width:44,height:44});
    await row.locator('summary').click();
    const input=row.locator('.publication-date input[type=text]');
    await input.fill('2031-02-30 00:00:00');
    assert.ok(await row.locator('.publication-date .action-primary').isDisabled());
    assert.deepEqual(await overflows(),[]);
    await row.locator('.publication-date .action-danger').click();
    if(await page.locator('dialog[open]').count())await page.locator('dialog[open] .dialog-confirm').click();
    await page.locator('.advanced-filters summary').click();
    await page.locator('.range-fields input[type=text]').first().fill('2031-01-01 00:00:00');
    assert.match(await page.locator('.active-range').innerText(),/2031-01-01 00:00:00/);
  }
}));

test('C01/36: equal names in different purposes remain distinct with persistent visible labels', {timeout:40000},()=>author(async({page,goto,f,post})=>{
  const name='海-'+randomUUID();
  for(const group of ['tip','memo'])await post('series/'+f.seriesA+'/masters/tags',{group,name,order:0});
  await page.setViewportSize({width:320,height:760});
  await goto('/masters/tags');
  const rows=page.locator('[data-master]').filter({hasText:name});
  await rows.first().waitFor();
  assert.equal(await rows.count(),2);
  const labels=await rows.locator('button:has(.bi-trash3)').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label')));
  assert.equal(new Set(labels).size,2);
  for(const purpose of ['設定','メモ'])assert.ok(labels.some(l=>l.includes(purpose)&&l.includes(name)));
  await rows.first().locator('.master-toggle').click();
  await page.getByRole('button',{name:/新規入力$/}).click();
  for(const group of [page.locator('.master-table tbody tr').first(),rows.first()]){
    for(const input of await group.locator('input,select').all()){
      assert.ok(await input.evaluate(e=>[...e.labels].some(l=>l.querySelector('.master-field-name')?.getBoundingClientRect().width>0)));
    }
  }
  assert.equal(await page.locator('.page-title').getByRole('button',{name:'再読込'}).count(),1);
  const selected=rows.first();
  const identity=await selected.locator('.master-toggle').innerText();
  await selected.getByLabel('名称',{exact:true}).fill('');
  const discard=selected.getByRole('button',{name:/未保存入力を破棄$/});
  assert.ok((await discard.getAttribute('aria-label')).includes(name));
  await discard.click();
  const confirmation=page.locator('dialog[open] .dialog-targets');
  await confirmation.waitFor();
  for(const part of identity.split(/\s+/))assert.ok((await confirmation.innerText()).includes(part),part);
  await page.keyboard.press('Escape');
}));

test('C01/19/29/34: empty, expanded and populated child collections', {timeout:60000},()=>author(async({page,goto,f,post})=>{
  await page.setViewportSize({width:390,height:844});
  for(const [kind,parentId,group,existing,selector] of [['tip',f.category,'settings/tips',f.tip,'.tip-section-list'],['language',f.seriesA,'dictionaries/languages',f.language,'.language-grammar-list']]){
    const {id}=await post('nodes',{kind,parentId,content:{title:randomUUID(),body:'',details:{}}});
    const list=page.locator(selector);
    await goto('/'+group+'/'+id+'/edit');
    await list.waitFor();
    assert.equal(await list.locator('.bi-plus-square').count(),1);
    assert.ok(await list.locator('.child-add.action-accent').isVisible());
    await goto('/'+group+'/'+existing+'/edit');
    await list.locator('.child-name').first().waitFor();
    assert.equal(await list.locator('.action-accent:has(.bi-plus-square)').count(),2);
    await list.locator('.child-name').first().click();
    const box=list.locator('.section-draft');
    await box.waitFor();
    assert.equal(await style(box,'backgroundColor'),'rgb(38, 38, 38)');
    assert.equal(await style(box,'borderLeftWidth'),'1px');
    assert.notEqual(await style(box,'boxShadow'),'none');
    await box.locator('button:has(.bi-calendar-plus)').click();
    await box.locator('input[placeholder="YYYY-MM-DD HH:mm:ss"]').fill('2099-01-01 12:00:00');
    assert.ok(await box.getByRole('button',{name:'公開予約'}).evaluate(b=>b.classList.contains('action-primary')));
  }
}));

test('C01/02/08/19/27/35/36: native action surfaces, memo icons and an embedded tag master', {timeout:65000},()=>author(async({page,goto,f,post,base})=>{
  const title='memo-'+randomUUID();
  const tag=await post('series/'+f.seriesA+'/masters/tags',{name:title,group:'memo',order:0});
  await post('series/'+f.seriesA+'/memos',{title,body:'Memo',tags:[tag.id]});
  await page.setViewportSize({width:1440,height:900});
  await goto('/memos');
  for(const control of [page.locator('.page-top-panel a[href="#top"]'),page.locator('button[data-author-logout]')]){
    await control.waitFor();
    const shape=await control.evaluate(e=>{
      const s=getComputedStyle(e);
      return [s.backgroundColor,s.borderWidth,s.borderTopColor===s.color,e.getBoundingClientRect().height>=44];
    });
    assert.deepEqual(shape,['rgba(0, 0, 0, 0)','1px',true,true]);
  }
  const memo=page.locator('.memo-list li').filter({hasText:title});
  await memo.waitFor();
  for(const [icon,label] of [['clock','更新日'],['tag','タグ']]){
    const meta=memo.locator('.memo-meta:has(.bi-'+icon+')');
    assert.equal(await style(meta.locator('i'),'marginInlineEnd'),'6px');
    assert.equal(await meta.locator('.visually-hidden').textContent(),label);
  }
  await page.setViewportSize({width:390,height:844});
  await goto('/settings/tips/'+f.tip+'/edit');
  await page.locator('.tag-picker a[aria-haspopup="dialog"]').first().click();
  const manager=page.locator('.tag-management-dialog[open]');
  await manager.getByRole('button',{name:/新規入力$/}).click();
  await manager.locator('.master-table tbody tr').first().waitFor();
  for(const name of ['用途','名称','表示順']){
    const label=manager.locator('tbody tr:first-child .master-field-name').filter({hasText:name});
    assert.ok(await label.isVisible(),name);
    assert.ok(await label.evaluate(el=>!!el.closest('label')?.control),name);
  }
  await page.keyboard.press('Escape');
  await manager.waitFor({state:'hidden'});
  await goto('/stories/chapters/'+f.chapter+'/edit');
  const trigger=page.locator('.reference-trigger');
  await trigger.waitFor();
  assert.equal(await style(trigger,'backgroundColor'),'rgb(127, 223, 255)');
  assert.equal(await style(trigger,'color'),'rgb(0, 28, 38)');
  assert.equal(await style(page.locator('.topic-path .bi-chevron-right').first(),'paddingRight'),'6px');
  await page.goto(base+'/admin/masters/classifications');
  await page.getByRole('button',{name:/新規入力$/}).click();
  const create=page.locator('.master-table tbody tr:first-child');
  await create.waitFor();
  assert.deepEqual(await create.locator('.master-field-name:visible').allTextContents(),['種別','名称','値','表示順']);
}));

test('C17: embedded settings and grammar resolve uncertain order by reading, without resending or losing parent edits', {timeout:80000},()=>author(async({page,goto,post})=>{
  // The acceptance job shares one seed across suites. Own both sibling sets.
  const add=async(kind,parentId)=>{
    const title=randomUUID();
    const {id}=await post('nodes',{kind,parentId,content:{title,body:'',details:{}}});
    return {id,title};
  };
  const series=await add('series',null);
  const category=await add('category',series.id);
  for(const [kind,owner,path,selector] of [
    ['tipSection',await add('tip',category.id),'settings/tips','.tip-section-list'],
    ['grammar',await add('language',series.id),'dictionaries/languages','.language-grammar-list'],
  ]){
    await add(kind,owner.id);
    const created=await add(kind,owner.id);
    await goto('/'+path+'/'+owner.id+'/edit',series.id);
    const group=page.locator(selector);
    const row=group.locator('[data-child="'+created.id+'"]');
    await row.waitFor();
    const parent=page.locator('.studio-editor form input[data-field=title]').first();
    await parent.fill('unsaved '+kind);
    const titles=()=>group.locator('.child-name').allTextContents();
    const original=await titles();
    assert.equal(original.length,2);
    if(kind==='grammar')await row.locator('.child-name').click();
    if(kind==='grammar')await row.locator('.section-draft input[data-field=title]').waitFor();
    const buttons=group.locator('.adjacent-order-actions button');
    const check=group.getByRole('button',{name:'サーバーの表示順を確認',exact:true});
    let posts=0;
    await page.route('**/api/admin/order',async route=>{
      assert.equal(route.request().method(),'POST');
      posts++;
      if(posts===1)await route.abort('failed');
      else await route.continue();
    });
    const move=async()=>{
      await row.locator('.adjacent-order-actions button').first().click();
      await page.locator('dialog[open] .dialog-confirm').click();
      await group.getByRole('alert').waitFor();
      assert.ok(await buttons.evaluateAll(bs=>bs.length===4&&bs.every(b=>b.disabled)));
    };
    await row.locator('.adjacent-order-actions button').first().click();
    const targets=page.locator('dialog[open] .dialog-targets');
    await targets.waitFor();
    assert.ok((await targets.innerText()).includes(owner.title));
    assert.ok((await targets.innerText()).includes(kind==='grammar'?'文法':'設定項目'));
    await page.keyboard.press('Escape');
    await page.locator('dialog[open]').waitFor({state:'hidden'});
    assert.equal(posts,0);
    assert.deepEqual(await titles(),original);
    await move();
    const read=page.waitForResponse(r=>{
      const url=new URL(r.url());
      return r.request().method()==='GET'&&url.pathname==='/api/admin/editor-context'&&url.searchParams.get('id')===owner.id;
    });
    await check.click();
    assert.equal((await read).status(),200);
    await check.waitFor({state:'hidden'});
    assert.equal(posts,1);
    assert.deepEqual(await titles(),original);
    assert.equal(await parent.inputValue(),'unsaved '+kind);
    // A confirmed write whose response cannot be checked must also lock retry.
    const context='**/api/admin/editor-context?*';
    await page.route(context,route=>route.fulfill({status:503,json:{}}));
    await move();
    await check.click();
    await group.getByRole('alert').waitFor();
    assert.equal(posts,2);
    assert.ok(await buttons.evaluateAll(bs=>bs.length===4&&bs.every(b=>b.disabled)));
    await page.unroute(context);
    await check.click();
    await check.waitFor({state:'hidden'});
    assert.equal(posts,2);
    assert.deepEqual(await titles(),original.slice().reverse());
    assert.equal(await parent.inputValue(),'unsaved '+kind);
    assert.ok(await group.locator('.status-success').isVisible());
    if(kind==='grammar')assert.ok(await row.locator('.section-draft input[data-field=title]').isEnabled());
    await page.unroute('**/api/admin/order');
  }
}));
