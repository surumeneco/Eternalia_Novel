/** W04/W05 / AC-81,83,88,90,93,96: exploratory UI verification.
 * Fresh disposable database, synthetic author, no manual acceptance.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { selectSiblings, orderTitles, orderApply, moveRow } from './inline-order.mjs';
assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
assert.notEqual(process.env.NODE_ENV,'production');
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
const root='/admin/series/'+fixture.seriesA;
const groups=[
  ['stories/volumes',fixture.volume],['stories/parts',fixture.part],
  ['stories/chapters',fixture.chapter],['settings/categories',fixture.category],
  ['settings/tips',fixture.tip],
  ['dictionaries/languages',fixture.language],['dictionaries/words',fixture.word],
  ['dictionaries/grammar',fixture.grammar],['timeline/periods',fixture.period],
  ['timeline/events',fixture.event],
];
async function authorContext(browser,options={}){
  const context=await browser.newContext(options);
  await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  return context;
}
async function ready(page){
  await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
}
test('W04: each canonical management grid opens its own existing editor', {timeout:180000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const context=await authorContext(browser);
    const nodes=await (await context.request.get(base+'/api/admin/nodes')).json();
    const byId=new Map(nodes.map(n=>[n.id,n]));
    const page=await context.newPage();
    await page.goto(base+root+'/timeline');
    await page.waitForURL(url=>url.pathname===root+'/timeline/periods');
    await ready(page);
    const timelineNav=page.locator('main nav[aria-label="年表"]');
    const timelineTable=page.locator('main .admin-node-grid');
    for(const group of ['periods','events','periods']){
      const path=root+'/timeline/'+group;
      if(new URL(page.url()).pathname!==path)await timelineNav.locator('a[href="'+path+'"]').click();
      await page.waitForURL(url=>url.pathname===path);
      await timelineTable.locator('a[href="'+path+'/'+(group==='periods'?fixture.period:fixture.event)+'/edit"]').waitFor();
      assert.equal(await timelineNav.locator('a[aria-current="page"]').getAttribute('href'),path);
    }
    for(const [group,id] of groups){
      const grid=root+'/'+(group==='dictionaries/languages'?'dictionaries':group), edit=root+'/'+group+'/'+id+'/edit';
      await page.goto(base+grid); await ready(page);
      const row=page.locator('main .admin-node-grid tr').filter({has:page.locator('a[href="'+edit+'"]')});
      await row.waitFor();
      assert.equal(await row.locator('th[scope="row"]').innerText(),byId.get(id).draft.title,grid);
      assert.equal(await page.locator('main .admin-node-grid a[href*="'+fixture.languageB+'"]').count(),0,grid);
      if(group==='stories/chapters'){
        const headers=await page.locator('main .admin-node-grid thead th').allTextContents();
        const draftIndex=headers.indexOf('下書き更新日時'), publishedIndex=headers.indexOf('更新日');
        assert.ok(draftIndex>0&&publishedIndex>draftIndex);
        const node=byId.get(id);
        const format=stamp=>new Date(stamp+9*60*60*1000).toISOString().slice(0,19).replace('T',' ');
        assert.ok(Object.hasOwn(node,'draftUpdatedAt'));
        assert.equal(await row.locator('th,td').nth(draftIndex).innerText(),node.draftUpdatedAt===null?'記録なし':format(node.draftUpdatedAt));
        assert.equal(await row.locator('th,td').nth(publishedIndex).innerText(),node.published?format(node.published.publishedAt):'未公開');
      }
      if(group==='settings/categories'){
        const table=page.locator('main .admin-node-grid');
        const headers=await table.locator('thead th').allTextContents();
        const managedIndex=headers.indexOf('設定数');
        const publicIndex=headers.indexOf('公開数');
        assert.ok(managedIndex>0&&publicIndex>managedIndex);
        const response=await context.request.get(base+'/api/admin/nodes');
        assert.match(response.headers()['x-eternalia-server-time']??'',/^\d+$/);
        const fresh=await response.json();
        const published=await (await context.request.get(base+'/api/public/series/'+fixture.seriesA+'/tree')).json();
        const count=(items,kind,parent)=>items.filter(n=>n.kind===kind&&n.parentId===parent).length;
        await row.locator('th,td').nth(publicIndex).filter({hasText:/^\d+$/}).waitFor().catch(async error=>{
          console.error('category count row',await row.innerText().catch(()=>'<missing>'));throw error;
        });
        assert.equal(Number(await row.locator('th,td').nth(managedIndex).innerText()),count(fresh,'tip',id));
        assert.equal(Number(await row.locator('th,td').nth(publicIndex).innerText()),count(published,'tip',id));
      }
      if(group==='settings/tips'||group==='dictionaries/words'){
        const table=page.locator('main .admin-node-grid');
        const isWord=group==='dictionaries/words';
        assert.equal(await table.getByRole('columnheader',{name:isWord?'品詞・意味':'タグ',exact:true}).count(),1);
        if(isWord)assert.equal(await page.getByRole('combobox',{name:'品詞',exact:true}).count(),1);
        const search=page.getByRole('searchbox',{name:isWord?'単語を検索':'設定を検索',exact:true});
        await search.fill(byId.get(id).draft.title);
        await row.waitFor();
        assert.deepEqual(await table.locator('tbody th[scope="row"]').allTextContents(),[byId.get(id).draft.title]);
      }
      if(group==='dictionaries/languages'){
        const table=page.locator('main .admin-node-grid');
        assert.equal(await table.getByRole('columnheader',{name:'使用時期',exact:true}).count(),1);
        assert.equal(await row.locator('td').first().innerText(),byId.get(id).draft.details.usagePeriod||'未設定');
        assert.equal(await page.locator('main a[href="'+root+'/dictionaries/languages"]').count(),0);
        for(const target of ['words','grammar'])assert.equal(await page.locator('main a[href="'+root+'/dictionaries/'+target+'"]').count(),1);
        const createPath=root+'/create/language/'+fixture.seriesA;
        await page.locator('main .grid-create a[href="'+createPath+'"]').click();
        await page.locator('form.create-form').waitFor();
        await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        await page.locator('form.create-form').getByRole('button',{name:'キャンセル',exact:true}).click();
        await page.waitForURL(url=>url.pathname===grid);
        await row.waitFor();
      }
      await row.locator('a[href="'+edit+'"]').click();
      await page.waitForURL(url=>url.pathname===edit);
      // The page route may mount before the asynchronous author data/selection settles.
      const heading=page.locator('main .page-title h1').filter({hasText:byId.get(id).draft.title+'を編集'});
      await heading.waitFor({timeout:10000});
      assert.ok((await heading.innerText()).endsWith(byId.get(id).draft.title+'を編集'),edit);
      assert.equal(await page.locator('.studio-editor .create-form').count(),0,edit);
      await page.locator('.studio-editor .publication-editor').waitFor();
      const crumbs=page.locator('main nav.topic-path');
      assert.ok(!(await crumbs.innerText()).includes(await heading.innerText()),edit);
      const returnPath=grid;
      assert.equal(await crumbs.locator('a').last().getAttribute('href'),returnPath,edit);
      assert.equal(await page.locator('main a[href^="/studio"],main .studio-title').count(),0,edit);
    }
    const chapter=root+'/stories/chapters/'+fixture.chapter;
    await page.goto(base+chapter+'/preview');
    await page.locator('main').getByRole('heading',{name:byId.get(fixture.chapter).draft.title,exact:true}).waitFor();
    const returnLink=page.getByRole('link',{name:'編集に戻る',exact:true});
    assert.equal(await returnLink.getAttribute('href'),chapter+'/edit');
    await returnLink.click();
    await page.waitForURL(url=>url.pathname===chapter+'/edit');
    await context.close();
  }finally{await browser.close()}
});

test('W04: canonical foreign edit and anonymous/outsider access never expose author forms', {timeout:90000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser);
    const authorPage=await author.newPage();
    await authorPage.goto(base+root+'/dictionaries/languages/'+fixture.languageB+'/edit');
    await authorPage.locator('.admin-editor-page h1').waitFor();
    assert.equal(await authorPage.locator('.studio-editor').count(),0);
    await author.close();
    for(const token of [null,fixture.outsiderToken]){
      const ctx=await browser.newContext();
      if(token)await ctx.addCookies([{name:'eternalia_author',value:token,url:base,httpOnly:true,sameSite:'Lax'}]);
      const page=await ctx.newPage();
      for(const path of [root+'/stories/chapters',root+'/stories/chapters/'+fixture.chapter+'/edit',root+'/publication']){
        await page.goto(base+path); await ready(page);
        assert.equal(await page.locator('main .studio-editor,main .admin-node-grid,main .publication-row').count(),0,path);
        assert.equal(await page.locator('#global-navigation a[href="/admin"]').count(),0,path);
      }
      await ctx.close();
    }
  }finally{await browser.close()}
});

test('W05: 320px and desktop shell labels, locale and Escape behavior', {timeout:90000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,1280]){
      const context=await browser.newContext({viewport:{width,height:844}});
      const page=await context.newPage();
      await page.goto(base+'/series/'+fixture.seriesA); await ready(page);
      await page.locator('button.locale-switch:not(:disabled)').waitFor();
      const labels=['表示言語を選択'];
      if(width===320)labels.push('更新情報メニュー','メインメニュー');
      for(const label of labels){
        const button=page.getByRole('button',{name:label,exact:true});
        await button.waitFor();
        assert.equal(await button.locator(label==='表示言語を選択'?'i.bi.bi-globe[aria-hidden="true"]':'.menu-glyph[aria-hidden="true"]').count(),1);
      }
      const locale=page.getByRole('button',{name:'表示言語を選択'});
      const header=page.locator('.site-header');
      const height=(await header.boundingBox()).height;
      if(width===320){
        for(const label of ['メインメニュー','更新情報メニュー']){
          const toggle=page.getByRole('button',{name:label});
          await toggle.click();
          assert.equal(await toggle.getAttribute('aria-expanded'),'true');
          await page.keyboard.press('Escape');
          assert.equal(await toggle.getAttribute('aria-expanded'),'false');
          assert.ok(Math.abs((await header.boundingBox()).height-height)<=1);
        }
      }
      await locale.click();
      await page.locator('#language-list').waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await locale.getAttribute('aria-expanded'),'false');
      await locale.click();
      await page.locator('#language-list').getByRole('button',{name:'English'}).click();
      await page.locator('html[lang="en"]').waitFor();
      assert.ok((await page.locator('main').innerText()).includes(fixture.prefix+'-world-A'));
      await context.close();
    }
  }finally{await browser.close()}
});

test('W05: the desktop header marks one section and keeps search with the account tools', {timeout:60000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1366,height:844}});
    const series='/series/'+fixture.seriesA;
    const nav=page.locator('#global-navigation');
    for(const [url,href,state] of [
      [series+'/stories', series+'/stories', 'page'],
      [series+'/stories/'+fixture.volume+'/parts/'+fixture.part+'/chapters/'+fixture.chapter, series+'/stories', 'location'],
      [series+'/settings/'+fixture.category+'/'+fixture.tip, series+'/settings', 'location'],
      ['/search?series='+fixture.seriesA, '/search?series='+fixture.seriesA, 'page']
    ]){
      await page.goto(base+url);
      await page.locator('button.locale-switch:enabled').waitFor();
      const current=nav.locator('a[aria-current]');
      assert.equal(await current.count(),1,url);
      assert.equal(await current.getAttribute('href'),href);
      assert.equal(await current.getAttribute('aria-current'),state);
      const marks=await current.evaluate(el=>{
        const rule=getComputedStyle(el,'::before'), diamond=getComputedStyle(el,'::after');
        return parseFloat(rule.width)>parseFloat(rule.height) && parseFloat(rule.height)>0 &&
          diamond.width===diamond.height && parseFloat(diamond.width)>0 && diamond.transform!=='none';
      });
      assert.ok(marks,'current section has both the rule and the diamond');
    }
    const timeline=await nav.locator('a[href$="/timeline"]').boundingBox();
    const search=await nav.locator('a[href^="/search"]').boundingBox();
    const login=await nav.locator('a[href="/login"]').boundingBox();
    assert.ok(search.x-(timeline.x+timeline.width)>login.x-(search.x+search.width));
    await page.goto(base+'/');
    assert.equal(await nav.locator('[aria-disabled=true]').count(),4);
    assert.equal(await nav.locator('a[aria-current]').getAttribute('href'),'/');
  }finally{await browser.close()}
});

test('W05: F1 uses the full header height and keeps the current mark through hover, focus and press', {timeout:60000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:844}});
    await page.goto(base+'/series/'+fixture.seriesA+'/stories');
    await page.locator('.locale-switch:enabled').waitFor();
    const row=page.locator('.header-inner');
    const nav=page.locator('#global-navigation');
    const current=nav.locator('a[aria-current]');
    const colors=async el=>el.evaluate(item=>{
      const style=getComputedStyle(item);
      return {bg:style.backgroundColor,fg:style.color,ring:style.outline,
        mark:getComputedStyle(item,'::after').boxShadow};
    });
    const header=await row.boundingBox();
    const box=await current.boundingBox();
    const plain=await colors(current);
    const x=box.x+box.width/2;
    for(const y of [header.y+1,header.y+header.height-1]){
      await page.mouse.move(x,y);
      const hover=await colors(current);
      assert.equal(hover.bg,'rgb(153, 229, 255)');
      assert.equal(hover.fg,plain.fg);
      assert.ok(hover.mark.includes(hover.bg),'diamond cutout matches the band');
    }
    await page.mouse.move(1,100);
    await nav.locator('a[href="/series"]').focus();
    await page.keyboard.press('Tab');
    assert.ok(await current.evaluate(el=>el.matches(':focus-visible')));
    const focus=await colors(current);
    assert.equal(focus.bg,'rgb(127, 223, 255)');
    assert.equal(focus.ring,'rgb(0, 42, 51) solid 2px');
    await page.mouse.move(x,header.y+1);
    assert.equal((await colors(current)).ring,focus.ring);
    await page.mouse.down();
    const pressed=await colors(current);
    assert.equal(pressed.bg,'rgb(114, 219, 255)');
    assert.equal(pressed.fg,plain.fg);
    assert.ok(pressed.mark.includes(pressed.bg));
    assert.deepEqual(await row.boundingBox(),header);
    await page.mouse.move(1,100);
    await page.mouse.up();

    for(const width of [1101,1100,390,320]){
      await page.setViewportSize({width,height:844});
      const controls=width>1100?'.header-nav a,.icon-button:visible':'.icon-button:visible';
      const items=row.locator(controls);
      assert.ok(await items.count()>=(width>1100?9:3));
      assert.ok(await items.evaluateAll(nodes=>nodes.every(el=>{
        const r=el.getBoundingClientRect(),h=el.closest('.header-inner').getBoundingClientRect();
        return r.top===h.top && r.bottom===h.bottom;
      })),`${width}px controls fill the row`);
      const globe=page.locator('button.locale-switch');
      await globe.hover({position:{x:20,y:1}});
      assert.equal((await colors(globe)).bg,'rgb(153, 229, 255)');
      await globe.click({position:{x:20,y:1}});
      await page.locator('#language-list').waitFor();
      assert.equal((await colors(globe)).bg,'rgb(0, 95, 127)');
      await page.mouse.down();
      assert.equal((await colors(globe)).bg,'rgb(0, 76, 102)');
      await page.mouse.up();
      await page.locator('#language-list').waitFor({state:'hidden'});
    }

    await page.emulateMedia({forcedColors:'active'});
    const visibleInk=el=>el.evaluate(item=>{
      const surface=getComputedStyle(item.closest('.site-header')).backgroundColor;
      return ['::before','::after'].every(part=>getComputedStyle(item,part).backgroundColor!==surface);
    });
    assert.ok(await visibleInk(row.locator('.nav-toggle .menu-glyph')),'menu strokes survive forced colors');
    await page.setViewportSize({width:1366,height:844});
    assert.ok(await visibleInk(current),'the rule and diamond survive forced colors');
  }finally{await browser.close()}
});

test('W05: the author header fits one row in both languages above the drawer breakpoint', {timeout:60000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const context=await authorContext(browser,{viewport:{width:1101,height:844}});
    const page=await context.newPage();
    await page.goto(base+'/series/'+fixture.seriesA+'/stories');
    await page.locator('#global-navigation [data-author-logout]').waitFor();
    for(const lang of ['ja','en']){
      if(lang==='en'){
        await page.locator('button.locale-switch:enabled').click();
        await page.locator('#language-list').getByText('English',{exact:true}).click();
      }
      await page.locator('html[lang='+lang+']').waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const centers=await page.locator('.header-nav a, .header-nav label, .header-nav button, button.locale-switch')
        .evaluateAll(items=>items.map(item=>{const r=item.getBoundingClientRect();return r.y+r.height/2}));
      assert.ok(Math.max(...centers)-Math.min(...centers)<1,lang+' header wraps');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      const logout=page.locator('[data-author-logout]');
      const row=await page.locator('.header-inner').boundingBox();
      const button=await logout.boundingBox();
      for(const y of [row.y+1,row.y+row.height-1]){
        await page.mouse.move(button.x+button.width/2,y);
        assert.ok(await logout.evaluate(el=>el.matches(':hover') &&
          getComputedStyle(el,'::before').backgroundColor==='rgb(153, 229, 255)'),lang+' logout hit area');
      }
    }
  }finally{await browser.close()}
});

test('AC-85/86: mobile overlays contain keyboard focus, block background and restore the opener', {timeout:90000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,390]){
      const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true});
      const page=await context.newPage();
      await page.goto(base+'/series/'+fixture.seriesA);
      await ready(page);
      const main=page.locator('#main-content');
      const footer=page.locator('.site-footer');
      const header=await page.locator('.site-header').boundingBox();
      const drawers=[];
      for(const [toggleSelector,panelSelector] of [['.nav-toggle','#global-navigation'],['.aside-toggle','#updates-aside']]){
        const toggle=page.locator(toggleSelector);
        await toggle.focus();
        await toggle.press('Enter');
        await page.waitForFunction(sel=>document.querySelector(sel)?.getAttribute('aria-expanded')==='true',toggleSelector);
        const panel=page.locator(panelSelector);
        await panel.waitFor();
        await page.waitForFunction(sel=>document.querySelector(sel)?.contains(document.activeElement),panelSelector);
        await panel.evaluate(e => Promise.all(e.getAnimations().map(a => a.finished)));
        const frame=await panel.boundingBox(),button=await toggle.boundingBox();
        assert.deepEqual(await page.locator('.site-header').boundingBox(),header);
        assert.ok(Math.abs(frame.y-(header.y+header.height))<=1 && Math.abs(frame.y+frame.height-844)<=1,JSON.stringify(frame));
        assert.ok(Math.abs(toggleSelector==='.nav-toggle'?frame.x+frame.width-width:frame.x)<=1);
        drawers.push([frame.width,frame.height,button.width,button.height,await panel.evaluate(el=>getComputedStyle(el).padding)]);
        if(drawers.length===2)assert.deepEqual(drawers[0],drawers[1]);
        assert.equal(await main.evaluate(el=>el.inert),true,'background content must be inert');
        assert.equal(await footer.evaluate(el=>el.inert),true,'footer must be inert');
        await page.locator('.page-top-panel a').evaluate(el=>el.focus());
        assert.equal(await main.evaluate(el=>el.contains(document.activeElement)),false);
        // Confirmed mobile-shell-focus requires actual focus circulation, not
        // merely remaining within the panel. Derive the expected targets from
        // the rendered native tab stops, independently of the product handler.
        const controls=[];
        for(const candidate of await panel.locator('a[href], button, [tabindex]').all()){
          if(await candidate.isVisible() && await candidate.evaluate(el=>el.tabIndex>=0&&!el.matches(':disabled')&&!el.closest('[inert]'))) controls.push(candidate);
        }
        const ring=[toggle,...controls];
        assert.equal(await (controls[0]??panel).evaluate(el=>el===document.activeElement),true,'opening focuses the first real panel control, or the empty panel');
        for(const direction of [1,-1]){
          await toggle.focus();
          for(let step=1;step<=ring.length;step++){
            await page.keyboard.press(direction===1?'Tab':'Shift+Tab');
            const index=(ring.length+direction*step)%ring.length;
            assert.equal(await ring[index].evaluate(el=>el===document.activeElement),true,
              JSON.stringify({width,panelSelector,direction,step,index,ringSize:ring.length}));
          }
        }
        await page.keyboard.press('Escape');
        await page.waitForFunction(sel=>document.activeElement===document.querySelector(sel),toggleSelector);
        assert.equal(await toggle.getAttribute('aria-expanded'),'false');
        assert.equal(await main.evaluate(el=>el.inert),false);
        assert.equal(await footer.evaluate(el=>el.inert),false);
        await toggle.tap();
        await page.locator('.mobile-menu-backdrop').waitFor();
        await page.touchscreen.tap(toggleSelector==='.nav-toggle'?4:width-4,800);
        await page.waitForFunction(sel=>document.querySelector(sel)?.getAttribute('aria-expanded')==='false',toggleSelector);
        await page.waitForFunction(sel=>document.querySelector(sel)===document.activeElement,toggleSelector);
        assert.equal(await main.evaluate(el=>el.inert),false);
      }
      // A switch must keep exactly one panel open and restore the new opener.
      const navToggle=page.locator('.nav-toggle');
      const asideToggle=page.locator('.aside-toggle');
      await navToggle.click();
      await asideToggle.click();
      await page.waitForFunction(()=>document.querySelector('.aside-toggle')?.getAttribute('aria-expanded')==='true');
      assert.equal(await navToggle.getAttribute('aria-expanded'),'false');
      assert.equal(await main.evaluate(el=>el.inert),true);
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>document.activeElement===document.querySelector('.aside-toggle'));
      // A real responsive transition must close the mobile overlay, not keep
      // the desktop background inert or force focus to a hidden toggle.
      await navToggle.click();
      await page.setViewportSize({width:1280,height:844});
      await page.waitForFunction(()=>document.querySelector('.nav-toggle')?.getAttribute('aria-expanded')==='false'&&!document.querySelector('main')?.inert);
      assert.equal(await page.locator('.mobile-menu-backdrop').count(),0);
      await page.setViewportSize({width,height:844});
      await navToggle.waitFor();
      await navToggle.click();
      const stories='/series/'+fixture.seriesA+'/stories';
      await page.locator('#global-navigation a[href="'+stories+'"]').click();
      await page.waitForURL(url=>url.pathname===stories);
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#main-content')&&!document.querySelector('#main-content')?.inert);
      assert.equal(await navToggle.getAttribute('aria-expanded'),'false');
      await context.close();
    }
  }finally{await browser.close()}
});

test('AC-89/96: canonical text and controls respect inherited browser fonts and reflow at 320/640 CSS pixels', {timeout:150000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    // 640 CSS px is the reflow viewport of a 1280px desktop at 200%;
    // this is a viewport proxy, not an OS/browser zoom or screen reader test.
    const paths=['/series/'+fixture.seriesA+'/stories/'+fixture.volume+'/parts/'+fixture.part+'/chapters/'+fixture.chapter,
      root+'/stories/chapters',root+'/stories/chapters/'+fixture.chapter+'/edit',root+'/publication'];
    for(const width of [320,640]){
      const ctx=await authorContext(browser,{viewport:{width,height:900},deviceScaleFactor:width===640?2:1});
      const page=await ctx.newPage();
      for(const path of paths){
        await page.goto(base+path);
        await ready(page);
        const expected=path.endsWith('/edit')?'.studio-editor .publication-editor':path.endsWith('/publication')?'.publication-row':path.endsWith('/chapters')?'.admin-node-grid':'main article';
        await page.locator(expected).first().waitFor();
        const before=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
        assert.ok(before.scroll<=before.viewport+1,JSON.stringify({path,width,before}));
        // A browser/user preference expressed at the root must flow through
        // normal text and input/control surfaces, excluding icon pseudoelements.
        const samples=await page.evaluate(()=>{
          document.documentElement.style.fontFamily='monospace';
          const selectors=['main h1','main h2','main p','main a','main button','main input:not([type="checkbox"]):not([type="radio"])','main textarea','main select'];
          const found=[];
          for(const selector of selectors){
            const nodes=Array.from(document.querySelectorAll(selector)).filter(el=>el.getClientRects().length>0);
            for(const el of nodes.slice(0,4))found.push({selector,font:getComputedStyle(el).fontFamily});
          }
          document.documentElement.style.removeProperty('font-family');
          return found;
        });
        assert.ok(samples.length>=3,path);
        for(const sample of samples)assert.equal(sample.font,'monospace',JSON.stringify({path,width,sample}));
        await page.getByRole('button',{name:'表示言語を選択'}).click();
        await page.locator('#language-list').getByRole('button',{name:'English'}).click();
        await page.locator('html[lang="en"]').waitFor();
        const english=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
        assert.ok(english.scroll<=english.viewport+1,JSON.stringify({path,width,english}));
        await page.getByRole('button',{name:'Choose interface language'}).click();
        await page.locator('#language-list').getByRole('button',{name:'日本語'}).click();
        await page.locator('html[lang="ja"]').waitFor();
      }
      await ctx.close();
    }
  }finally{await browser.close()}
});

test('AC-83: an expired server session removes author entry controls on public-page focus and rejects protected routes and writes', {timeout:90000},async()=>{
  const {createHash,randomBytes}=await import('node:crypto');
  const {default:pg}=await import('pg');
  assert.ok(process.env.DATABASE_URL);
  const authorId=process.env.HTTP_ACCEPTANCE_TEST_AUTHOR_ID;
  assert.match(authorId??'',/^\d{15,25}$/);
  const token=randomBytes(32).toString('hex');
  const digest=createHash('sha256').update(token).digest('hex');
  const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1});
  const browser=await chromium.launch({headless:true});
  try{
    await pool.query("INSERT INTO author_sessions(session_digest,discord_user_id,expires_at) VALUES ($1,$2,NOW() + INTERVAL '1 hour')",[digest,authorId]);
    const ctx=await browser.newContext({viewport:{width:1280,height:900}});
    await ctx.addCookies([{name:'eternalia_author',value:token,url:base,httpOnly:true,sameSite:'Lax'}]);
    const page=await ctx.newPage();
    await page.goto(base+'/'); await ready(page);
    const header=page.locator('#global-navigation a[href="/admin"]');
    const footer=page.locator('footer a[href="/admin"]');
    const create=page.locator('main .author-create-link');
    await header.waitFor();await footer.waitFor();await create.first().waitFor();
    await pool.query("UPDATE author_sessions SET expires_at=NOW()-INTERVAL '1 second' WHERE session_digest=$1",[digest]);
    const me=await ctx.request.get(base+'/api/auth/me');
    assert.equal((await me.json()).authenticated,false);
    await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await header.waitFor({state:'detached'});
    await footer.waitFor({state:'detached'});
    await create.first().waitFor({state:'detached'});
    assert.equal(await page.locator('main .author-create-link,main .author-edit-link').count(),0);
    assert.equal((await ctx.request.get(base+'/api/admin/nodes')).status(),401);
    const result=await ctx.request.post(base+'/api/admin/nodes',{headers:{origin:base},data:{kind:'series',parentId:null,content:{title:fixture.prefix+'-expired-write',body:'',details:{}}}});
    assert.equal(result.status(),401);
    for(const routePath of [root+'/stories/chapters/'+fixture.chapter+'/edit',root+'/publication','/admin/series/create']){
      await page.goto(base+routePath);await page.waitForURL(url=>url.pathname==='/login');
      assert.equal(await page.locator('main .studio-editor,main .create-form,main .publication-row').count(),0);
      assert.equal(await page.locator('#global-navigation a[href="/admin"],footer a[href="/admin"]').count(),0);
    }
    await ctx.close();
    const author=await authorContext(browser);
    const nodes=await (await author.request.get(base+'/api/admin/nodes')).json();
    assert.ok(!nodes.some(node=>node.draft.title===fixture.prefix+'-expired-write'));
    await author.close();
  }finally{
    await pool.query('DELETE FROM author_sessions WHERE session_digest=$1',[digest]);
    await pool.end();await browser.close();
  }
});

/** A-GR07 / 320 Table: native table scroll, visible keyboard focus and edit
 * navigation on narrow viewports. 640px is a viewport proxy for 200% desktop
 * reflow, not a claim of physical device or browser zoom acceptance. */
const scrollCases=[
  ['stories/chapters',fixture.chapter],
  ['settings/tips',fixture.tip],
  ['dictionaries/words',fixture.word],
];
async function scrollGrid(page,group,id,owner=root){
  const grid=owner+'/'+(group==='dictionaries/languages'?'dictionaries':group), edit=owner+'/'+group+'/'+id+'/edit';
  await page.goto(base+grid);await ready(page);
  const scroller=page.locator('main .admin-grid-scroller');
  const link=scroller.locator('a[href="'+edit+'"]');
  await link.waitFor();
  // Wait for the client snapshot after hydration, not the initial SSR table.
  await page.waitForFunction(({edit})=>{
    const sc=document.querySelector('main .admin-grid-scroller');
    if(!sc)return false;
    const a=Array.from(sc.querySelectorAll('a[href]')).find(el=>el.getAttribute('href')===edit);
    const row=a?.closest('tr');
    const text=row?.textContent??'';
    return !!row&&!text.includes('実効公開状態未取得')&&!text.includes('Publication status unavailable');
  },{edit});
  return {scroller,link,edit};
}
async function gridGeometry(scroller){
  return scroller.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,left:el.scrollLeft,
    documentWidth:document.documentElement.clientWidth,documentScroll:document.documentElement.scrollWidth}));
}
test('A-GR07: narrow management tables permit visible keyboard scrolling and edit navigation',{timeout:150000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,390,640]){
      const context=await authorContext(browser,{viewport:{width,height:844},deviceScaleFactor:width===640?2:1,reducedMotion:'reduce'});
      try{
        const page=await context.newPage();
        for(const [group,id] of scrollCases){
          const {scroller,link,edit}=await scrollGrid(page,group,id);
          const initial=await gridGeometry(scroller);
          assert.ok(initial.documentScroll<=initial.documentWidth+1,JSON.stringify({width,group,initial}));
          // Reach the scroll region using actual Tab navigation. Entering an
          // off-screen edit link instead of the region leaves no independent
          // way to compare non-interactive columns with focus visible.
          for(let i=0;i<100;i++){
            await page.keyboard.press('Tab');
            if(await scroller.evaluate(el=>el.contains(document.activeElement)))break;
          }
          const focus=await scroller.evaluate(el=>({self:document.activeElement===el,inside:el.contains(document.activeElement),
            tag:document.activeElement?.tagName,focusVisible:el.matches(':focus-visible'),outline:getComputedStyle(el).outlineStyle,
            label:el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')}));
          console.log('A-GR07 keyboard initial',JSON.stringify({width,group,initial,focus}));
          assert.ok(focus.inside,JSON.stringify({width,group,focus}));
          if(initial.scroll>initial.width+1){
            assert.ok(focus.self&&focus.focusVisible&&focus.outline!=='none',JSON.stringify({width,group,focus}));
            // Native scrolling can still be accelerating when scrollLeft first
            // becomes positive. Wait for the complete first key gesture.
            await scroller.evaluate(el=>el.addEventListener('scrollend',()=>el.dataset.rightDone='1',{once:true}));
            await page.keyboard.press('ArrowRight');
            await page.waitForFunction(()=>{
              const el=document.querySelector('main .admin-grid-scroller');
              return el?.dataset.rightDone==='1' && el.scrollLeft>0;
            });
            await page.keyboard.press('ArrowLeft');
            await page.waitForFunction(()=>document.querySelector('main .admin-grid-scroller')?.scrollLeft<=1);
          }
          let reached=false;
          for(let i=0;i<100;i++){
            if(await link.evaluate(el=>el===document.activeElement)){reached=true;break;}
            await page.keyboard.press('Tab');
          }
          assert.ok(reached,JSON.stringify({width,group}));
          const visible=await link.evaluate(el=>{
            const r=el.getBoundingClientRect(),s=el.closest('.admin-grid-scroller').getBoundingClientRect();
            return r.left>=Math.max(s.left,0)-1&&r.right<=Math.min(s.right,innerWidth)+1&&r.top>=0&&r.bottom<=innerHeight+1&&el.matches(':focus-visible');
          });
          assert.ok(visible,JSON.stringify({width,group,geometry:await gridGeometry(scroller)}));
          await page.keyboard.press('Enter');
          await page.waitForURL(url=>url.pathname===edit);
          await page.locator('main .studio-editor .publication-editor').waitFor();
        }
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
test('A-GR07: emulated touch scroll stays inside the table and reaches editing',{timeout:150000},async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [320,390]){
      const context=await authorContext(browser,{viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
      try{
        const page=await context.newPage();
        const cdp=await context.newCDPSession(page);
        for(const [group,id] of scrollCases){
          const {scroller,link,edit}=await scrollGrid(page,group,id);
          await scroller.scrollIntoViewIfNeeded();
          const initial=await gridGeometry(scroller);
          if(initial.scroll>initial.width+1){
            const box=await scroller.boundingBox();
            assert.ok(box&&box.width>60&&box.height>20);
            const x=Math.round(box.x+box.width*.8),y=Math.round(Math.min(box.y+box.height/2,800));
            // Dispatch a bounded leftward finger drag within the visible table.
            // A single synthetic gesture can leave the viewport or be ignored
            // in headless mobile emulation; actual touch moves are observable.
            // A tap during kinetic scrolling only stops the fling in Chromium.
            const gesture=await scroller.evaluateHandle(el=>{
              const state={ended:false};
              el.addEventListener('scrollend',()=>{state.ended=true;},{once:true});
              return state;
            });
            await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
            for(let i=1;i<=8;i++){
              await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-Math.round(box.width*.6*i/8),y}]});
              await page.waitForTimeout(30);
            }
            await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
            await page.waitForFunction(state=>state.ended,gesture);
            await gesture.dispose();
            await page.waitForFunction(()=>document.querySelector('main .admin-grid-scroller')?.scrollLeft>0);
          }
          const after=await gridGeometry(scroller);
          console.log('A-GR07 touch',JSON.stringify({width,group,initial,after}));
          assert.ok(after.documentScroll<=after.documentWidth+1,JSON.stringify({width,group,after}));
          // A genuine tap should reach the same canonical editor after scroll.
          // Playwright may scroll vertically to the row, but touch scroll must
          // already have changed the table's horizontal position.
          await link.tap();
          await page.waitForURL(url=>url.pathname===edit);
          await page.locator('main .studio-editor .publication-editor').waitFor();
        }
        await cdp.detach();
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});

test('C14–18: inline sibling changes stay in one parent and restore the calling grid',{timeout:100000},async()=>{
  const browser=await chromium.launch();
  try {
    const context=await authorContext(browser,{viewport:{width:390,height:840},reducedMotion:'reduce'});
    const make=async(kind,parentId,title)=>{
      const r=await context.request.post(base+'/api/admin/nodes',{headers:{Origin:base},
        data:{kind,parentId,content:{title,body:'',details:{}}}});
      assert.equal(r.status(),201,await r.text());
      return (await r.json()).id;
    };
    const series=await make('series',null,'grid-'+crypto.randomUUID());
    const v1=await make('volume',series,'一編'), v2=await make('volume',series,'二編');
    const p1=await make('part',v1,'同名'),p2=await make('part',v2,'同名');
    const a=await make('chapter',p1,'前編'), b=await make('chapter',p1,'後編');
    await make('chapter',p2,'別の章');
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    const path='/admin/series/'+series+'/stories/chapters';
    await page.goto(base+path);
    await ready(page);
    await page.waitForFunction(()=>document.querySelectorAll('.admin-node-grid[data-ready="true"] tr [data-editor]').length===3);
    const names=()=>orderTitles(page).allTextContents();
    const order=page.locator('.grid-tools .action-primary');
    const group=page.locator('[data-parent-filter="part"]');
    const search=page.locator('.grid-filters input[type=search]');
    const aRow=page.locator('tr').filter({has:page.locator('[data-editor="'+a+'"]')});
    const down=aRow.locator('.adjacent-order-actions button').last();
    assert.deepEqual(await names(),['前編','後編','別の章']);
    assert.ok(await page.locator('.page-title button:disabled').count());
    assert.deepEqual((await group.locator('option').allTextContents()).slice(1),['一編 › 同名','二編 › 同名']);
    await search.fill('前編');
    assert.ok(await down.isDisabled());
    await search.fill('');
    await down.click();
    await order.waitFor();
    assert.deepEqual(await names(),['後編','前編','別の章']);
    assert.ok(await down.isDisabled());
    assert.ok(await aRow.locator('.adjacent-order-actions button').first().evaluate(el=>el===document.activeElement));
    await order.click();
    const dialog=page.locator('dialog[open]');
    await dialog.locator('button').first().click();
    assert.deepEqual(await names(),['後編','前編','別の章']);
    await order.click();
    const request=page.waitForRequest(r=>r.method()==='POST' && r.url().endsWith('/api/admin/order'));
    await dialog.locator('.dialog-confirm').click();
    const body=(await request).postDataJSON();
    assert.equal(body.parentId,p1);
    assert.deepEqual(body.orderedIds,[b,a]);
    assert.deepEqual(Object.keys(body.expectedRevisions).sort(),[a,b].sort());
    await page.locator('.grid-tools .status-success').waitFor();
    await group.selectOption(p1);
    await search.fill('後編');
    await page.locator('[data-editor="'+b+'"]').click();
    await page.locator('main .studio-editor .publication-editor').waitFor();
    await page.goBack();
    await page.waitForFunction(()=>document.querySelector('.grid-filters input[type=search]')?.value==='後編');
    assert.equal(await group.inputValue(),p1);
    assert.deepEqual(await names(),['後編']);
    const create=page.locator('.page-title .grid-create a');
    await create.focus();
    await create.press('Enter');
    await page.locator('form.create-form').getByRole('button',{name:'キャンセル'}).click();
    await page.waitForURL(url=>url.pathname===path);
    await page.waitForFunction(()=>document.querySelector('.grid-filters input[type=search]')?.value==='後編');
    await page.waitForFunction(()=>document.activeElement?.matches('.page-title .grid-create a'));
    assert.equal(await group.inputValue(),p1);
  } finally { await browser.close(); }
});

test('C16-4: phone layouts keep names, attributes, reordering and editing on screen without a horizontal gesture', {timeout:120000},async()=>{
  const browser=await chromium.launch({headless:true});
  try {
    const context=await authorContext(browser,{viewport:{width:320,height:844},hasTouch:true,isMobile:true});
    const page=await context.newPage();
    for(const [group,id] of groups){
      const {scroller,link}=await scrollGrid(page,group,id);
      const row=link.locator('xpath=ancestor::tr');
      for (const width of [320,390,640]) {
        await page.setViewportSize({width,height:844});
        const size=await gridGeometry(scroller);
        assert.ok(size.scroll<=size.width+1, JSON.stringify({group,width,size}));
        const layout=await row.evaluate(tr=>{
          const box=tr.getBoundingClientRect(),name=tr.querySelector('th').getBoundingClientRect();
          const headers=Array.from(tr.closest('table').querySelectorAll('thead th')).slice(1);
          const columns=headers.map(h=>h.textContent.trim());
          const labels=Array.from(tr.querySelectorAll('td'),(td,index)=>{
            if(!td.classList.contains('grid-publication'))return td.dataset.label;
            // Status labels remain accessible without visible headings on each row.
            if(td.hasAttribute('data-label') || !headers[index].querySelector('.visually-hidden'))return null;
            return td.getAttribute('aria-label')?.startsWith(columns[index]+' ')?columns[index]:null;
          });
          const visible=[...tr.querySelectorAll('a, button')].every(control=>{
            const r=control.getBoundingClientRect();
            return r.width>=44 && r.left>=box.left-1 && r.right<=box.right+1;
          });
          return {visible,labels,columns,stacked:tr.querySelector('td').getBoundingClientRect().top>=name.bottom-1};
        });
        assert.equal(layout.stacked,true,group);
        assert.deepEqual(layout.labels,layout.columns,group);
        assert.equal(layout.visible,true,group);
      }
    }
  } finally {await browser.close();}
});

test('C16/17/18: a full sibling set is required for recovery and successful read-back', {timeout:60000},async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await authorContext(browser);
    const add=async(kind,parentId,title)=>{
      const response=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},
        data:{kind,parentId,content:{title,body:'',details:{}}}});
      assert.equal(response.status(),201,await response.text());
      return (await response.json()).id;
    };
    const series=await add('series',null,'recovery-'+crypto.randomUUID());
    const first=await add('volume',series,'甲'),second=await add('volume',series,'乙');
    const page=await ctx.newPage();page.setDefaultTimeout(7000);
    const grid=base+'/admin/series/'+series+'/stories/volumes';
    let writes=0;
    page.on('request',req=>{if(req.method()==='POST'&&req.url()===base+'/api/admin/order')writes++;});
    await page.goto(grid);await selectSiblings(page,series);
    await moveRow(page,'甲を下へ移動');
    await page.reload();await selectSiblings(page,series);
    const search=page.locator('.grid-filters input[type=search]');
    const restore=page.getByRole('button',{name:'入力を復元',exact:true});
    await search.fill('不一致');
    assert.equal(await restore.count(),0);
    assert.equal(await page.locator('.adjacent-order-actions,.grid-tools button').count(),0);
    await search.fill('甲');
    await restore.click();
    await page.locator('.grid-tools [role=alert]').waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['甲']);
    assert.equal(await orderApply(page).count(),0);
    assert.equal(writes,0);
    await search.fill('');
    await restore.click();
    await orderApply(page).waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['乙','甲']);
    const endpoint=base+'/api/admin/grid/volume?seriesId='+series;
    await page.route(endpoint,route=>route.fulfill({status:503,body:'unavailable'}));
    await orderApply(page).click();
    const dialog=page.locator('dialog[open]');
    await dialog.locator('.dialog-confirm').click();
    await page.locator('.grid-tools [role=alert]').filter({hasText:'最新状態を取得できませんでした'}).waitFor();
    assert.equal(await page.locator('.grid-tools .status-success').count(),0);
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['乙','甲']);
    assert.ok(await search.isDisabled());
    assert.ok(await orderApply(page).isDisabled());
    assert.equal(await page.locator('.adjacent-order-actions button:enabled').count(),0);
    const reload=page.getByRole('button',{name:'手元の順序を破棄して再読込',exact:true});
    const check=page.getByRole('button',{name:'サーバーの表示順を確認',exact:true});
    await reload.click();await dialog.locator('button').first().click();
    assert.ok(await search.isDisabled());
    // Even a confirmed reload must retain the input when the read itself fails.
    const failedRead=page.waitForResponse(r=>r.url()===endpoint&&r.status()===503);
    await reload.click();await dialog.locator('.dialog-confirm').click();await failedRead;
    await page.waitForFunction(()=>[...document.querySelectorAll('.grid-tools button')].some(b=>b.textContent==='サーバーの表示順を確認'&&!b.disabled));
    assert.ok(await orderApply(page).isDisabled());
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['乙','甲']);
    await page.unroute(endpoint);
    await check.click();
    await page.locator('.grid-tools .status-success').waitFor();
    assert.ok(await search.isEnabled());
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['乙','甲']);
    assert.deepEqual(await page.locator('[data-editor]').evaluateAll(a=>a.map(el=>el.dataset.editor)),[second,first]);
    assert.equal(await restore.count(),0);
    assert.equal(writes,1);
    // A transport error before the server receives the write must not permit
    // resubmission until an explicit GET establishes the unchanged baseline.
    const api=base+'/api/admin/order';
    await page.route(api,route=>route.abort('failed'));
    await moveRow(page,'乙を下へ移動');
    await orderApply(page).click();await dialog.locator('.dialog-confirm').click();
    await check.waitFor();assert.ok(await orderApply(page).isDisabled());
    await page.unroute(api);
    await check.click();
    await page.locator('.grid-tools [role=alert]').filter({hasText:'変更前のまま'}).waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['甲','乙']);
    assert.equal(writes,2);
    assert.ok(await orderApply(page).isEnabled());
    // A successful HTTP read with the previous ranks is also unverified.
    const stale=await ctx.request.get(endpoint);
    await page.route(endpoint,route=>route.fulfill({response:stale}));
    await orderApply(page).click();await dialog.locator('.dialog-confirm').click();
    await check.waitFor();assert.ok(await orderApply(page).isDisabled());
    await page.unroute(endpoint);
    await check.click();await page.locator('.grid-tools .status-success').waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(),['甲','乙']);
    assert.equal(writes,3);
  }finally{await browser.close();}
});

test('C16/17/21/23: grid names, actions and dates stay legible at narrow desktop and phone widths', {timeout:90000},async()=>{
  const browser=await chromium.launch();
  try{
    const ctx=await authorContext(browser);
    const page=await ctx.newPage();page.setDefaultTimeout(7000);
    const create=async(kind,parentId,title,details={})=>{
      const response=await ctx.request.post(base+'/api/admin/nodes',{headers:{Origin:base},
        data:{kind,parentId,content:{title,body:'',details}}});
      assert.equal(response.status(),201,await response.text());
      return (await response.json()).id;
    };
    const series=await create('series',null,'layout-'+crypto.randomUUID()),owner='/admin/series/'+series;
    const period=await create('periodization',series,'long-period-name-'.repeat(7),{relativeYears:'0'});
    const event=await create('event',period,'event',{year:'12'});
    const category=await create('category',series,'場所'),tip=await create('tip',category,'港');
    for(const [language,width] of [['ja',320],['ja',390],['en',769],['en',1101],['ja',1366],['en',1366],['en',1680]]){
      await ctx.addCookies([{name:'eternalia-ui-language',value:language,url:base}]);
      await page.setViewportSize({width,height:840});
      for(const [group,id,scope] of [['stories/chapters',fixture.chapter,root],['timeline/events',event,owner]]){
        const {scroller}=await scrollGrid(page,group,id,scope);
        await page.locator('html[lang="'+language+'"]').waitFor();
        const advanced=page.locator('.advanced-filters summary');
        await advanced.click();
        await page.locator('[data-grid-date-field]').selectOption('created');
        await page.locator('[data-grid-range-start]').fill('2000-02-03 00:00:00');
        await page.locator('[data-grid-range-end]').fill('2099-04-05 23:59:07');
        await advanced.click();
        assert.match(await advanced.innerText(),/2000-02-03 00:00:00 .*2099-04-05 23:59:07 JST/);
        await page.evaluate(()=>document.fonts.ready);
        const size=await gridGeometry(scroller);
        assert.ok(size.documentScroll<=size.documentWidth+1&&size.scroll<=size.width+1&&size.left===0,JSON.stringify({language,width,group,size}));
        const controls=await scroller.evaluate(table=>{
          const {left,right}=table.getBoundingClientRect();
          const items=[...table.querySelectorAll('[data-editor], .adjacent-order-actions button')];
          return {count:items.length,clipped:items.filter(item=>{
            const rect=item.getBoundingClientRect();
            return rect.width<44||rect.height<44||rect.left<Math.max(left,0)-1||rect.right>Math.min(right,innerWidth)+1;
          }).map(item=>item.getAttribute('aria-label'))};
        });
        assert.ok(controls.count>=3);
        assert.deepEqual(controls.clipped,[],JSON.stringify({language,width,group}));
      }
    }
    await ctx.addCookies([{name:'eternalia-ui-language',value:'ja',url:base}]);
    await page.setViewportSize({width:390,height:840});
    const {link}=await scrollGrid(page,'settings/tips',tip,owner);
    const gap=await link.evaluate(a=>a.getBoundingClientRect().left-a.previousElementSibling.getBoundingClientRect().right);
    assert.equal(gap,6);
    const colour=(row,state)=>row.locator('[data-state="'+state+'"]').evaluate(el=>getComputedStyle(el).color);
    const short=link.locator('xpath=ancestor::tr');
    assert.equal(await colour(short,'unpublished'),'rgb(204, 204, 204)');
    assert.equal(await colour(short,'restricted'),'rgb(255, 186, 140)');
    await scrollGrid(page,'settings/tips',fixture.tip);
    const live=page.locator('tr').filter({has:page.locator('[data-editor="'+fixture.tip+'"]')});
    assert.equal(await colour(live,'public'),'rgb(127, 223, 255)');
    assert.equal(await colour(live,'readable'),'rgb(127, 223, 255)');
    const hidden=await scrollGrid(page,'settings/categories',fixture.hiddenCategory);
    assert.equal(await colour(hidden.link.locator('xpath=ancestor::tr'),'private'),'rgb(255, 186, 140)');
  }finally{await browser.close();}
});
