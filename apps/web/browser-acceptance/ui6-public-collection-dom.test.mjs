import { adminEditorUrl } from './admin-editor-url.mjs';
import { selectUiLanguage } from './ui-language.mjs';
/** Source-derived UI6-DOM-OBS: actual DOM and no-JS SSR, not a normative CAT Gate. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
const areas = [
  ['stories', 'ストーリー', 'book-A'],
  ['settings', '設定集', 'visible-category'],
  ['dictionaries', '辞書', 'visible-language'],
  ['timeline', '年表', 'visible-event'],
];

test('UI6-DOM-OBS-01/03/04: four anonymous public collections preserve semantic composition and mobile width',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable HTTP fixture required');
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      for (const [area, label, suffix] of areas) {
        const response = await page.goto(base + '/series/' + fixture.seriesA + '/' + area);
        assert.equal(response?.status(), 200, area);
        await page.locator('main').getByText(fixture.prefix+'-'+suffix,{exact:true}).first().waitFor();
        const dom = await page.evaluate(() => {
          const main = document.querySelector('.site-main');
          const nav = main?.querySelector('nav.topic-path');
          const panel = main?.querySelector('section.stone-panel');
          return {
            header: !!document.querySelector('header.site-header'),
            aside: !!document.querySelector('aside.site-aside'),
            main: main?.tagName === 'MAIN',
            footer: !!document.querySelector('footer.site-footer'),
            nav: !!nav && !!nav.getAttribute('aria-label'),
            navBeforePanel: nav?.parentElement === panel?.parentElement &&
              nav?.nextElementSibling === panel,
            heading: panel?.querySelector('h1')?.textContent?.trim(),
            readerListCount: panel?.querySelectorAll('ul.reader-list').length,
            authorCreateLinkCount: panel?.querySelectorAll('a[href^="/studio"],a[href^="/admin"]').length,
          };
        });
        assert.ok(dom.header && dom.aside && dom.main && dom.footer,
          area + ' must keep the v0.3 legacy reader shell: ' + JSON.stringify(dom));
        assert.equal(dom.nav, true, area + ' breadcrumb must have a semantic label');
        assert.equal(dom.navBeforePanel, true, area + ' breadcrumb must precede the content panel');
        assert.equal(dom.heading, label, area + ' heading is inside the stone content panel');
        if(area!=='timeline') assert.equal(dom.readerListCount, 1, area + ' has one domain list');
        else assert.equal(await page.locator('.period-filter').count(),1);
        assert.equal(dom.authorCreateLinkCount, 0, 'anonymous users must not see writer controls');

        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: 844 });
          const dimensions = await page.evaluate(() => ({
            clientWidth: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
          }));
          assert.ok(dimensions.scrollWidth <= dimensions.clientWidth + 2,
            area + ' ' + width + 'px horizontal overflow: ' + JSON.stringify(dimensions));
          assert.equal(await page.locator('.site-main section.stone-panel h1').innerText(), label);
        }
      }
      await context.close();
    } finally { await browser.close(); }
  });

test('UI6-DOM-OBS-02: all four published collections are readable in server HTML without JavaScript',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      for (const [area, label, suffix] of areas) {
        const response = await page.goto(base + '/series/' + fixture.seriesA + '/' + area);
        assert.equal(response?.status(), 200, area);
        assert.equal(await page.locator('.site-main section.stone-panel h1').innerText(), label);
        assert.ok((await page.locator('main section.stone-panel').innerText())
          .includes(fixture.prefix + '-'+suffix),
          area + ' must render published series in initial HTML');
        assert.equal(await page.locator('.site-main a[href^="/studio"],a[href^="/admin"]').count(), 0);
      }
      await context.close();
    } finally { await browser.close(); }
  });

const readerDetails = [
  { path: () => '/series/' + fixture.seriesA, title: () => fixture.prefix + '-world-A', kind: 'series' },
  { path: () => '/series/' + fixture.seriesA + '/settings/' + fixture.category + '/' + fixture.tip, title: () => fixture.prefix + '-visible-setting', kind: 'tip' },
  { path: () => '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter, title: () => fixture.prefix + '-chapter-A', kind: 'chapter' },
];

test('UI6-DETAIL-DOM-01/02: anonymous series, Tip, and chapter readers keep shell-to-content DOM composition across widths',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      for (const entry of readerDetails) {
        const response = await page.goto(base + entry.path());
        assert.equal(response?.status(), 200, entry.path());
        await page.locator('.site-main section.stone-panel h1').filter({ hasText: entry.title() }).waitFor();
        if (entry.kind === 'chapter') await page.locator('article nav.chapter-navigation').waitFor();
        const dom = await page.evaluate(() => {
          const main = document.querySelector('main.site-main');
          const nav = main?.querySelector('nav.topic-path');
          const panel = main?.querySelector('section.stone-panel');
          return {
            header: !!document.querySelector('header.site-header'),
            aside: !!document.querySelector('aside.site-aside'),
            main: main?.tagName === 'MAIN',
            footer: !!document.querySelector('footer.site-footer'),
            labelledNav: !!nav?.getAttribute('aria-label'),
            currentCrumb: !!nav?.querySelector('[aria-current="page"]'),
            navBeforePanel: nav?.parentElement === panel?.parentElement &&
              nav?.nextElementSibling === panel,
            panelCount: main?.querySelectorAll('section.stone-panel').length,
            headings: [...(panel?.querySelectorAll('h1') ?? [])].map(h => h.textContent?.trim()),
            authorEditLinks: main?.querySelectorAll('a[href^="/studio"],a[href^="/admin"]').length,
            chapterArticle: !!panel?.querySelector('article > .rich-content'),
            chapterNav: !!panel?.querySelector('article nav.chapter-navigation'),
          };
        });
        assert.ok(dom.header && dom.aside && dom.main && dom.footer,
          entry.kind + ' shell landmarks: ' + JSON.stringify(dom));
        assert.ok(dom.labelledNav && dom.currentCrumb && dom.navBeforePanel,
          entry.kind + ' breadcrumb and stone panel composition: ' + JSON.stringify(dom));
        assert.equal(dom.panelCount, 1, entry.kind + ' uses one reader panel');
        assert.deepEqual(dom.headings, [entry.title()], entry.kind + ' published H1');
        assert.equal(dom.authorEditLinks, 0, 'anonymous readers cannot see author edit links');
        if (entry.kind === 'chapter') {
          assert.equal(dom.chapterArticle, true, 'chapter RichContent stays inside its article');
          assert.equal(dom.chapterNav, true, 'chapter navigation stays inside its article');
        }
        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: 844 });
          const dimensions = await page.evaluate(() => ({
            client: document.documentElement.clientWidth,
            scroll: document.documentElement.scrollWidth,
          }));
          assert.ok(dimensions.scroll <= dimensions.client + 2,
            entry.kind + ' at ' + width + 'px overflow: ' + JSON.stringify(dimensions));
          assert.equal(await page.locator('.site-main section.stone-panel h1').innerText(), entry.title());
        }
      }
      await context.close();
    } finally { await browser.close(); }
  });

test('UI6-DETAIL-DOM-03: no-JavaScript SSR retains public series, Tip, and both chapter pages without draft content',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      for (const entry of readerDetails) {
        const response = await page.goto(base + entry.path());
        assert.equal(response?.status(), 200, entry.path());
        assert.equal(await page.locator('.site-main section.stone-panel h1').innerText(), entry.title());
        assert.equal(await page.locator('.site-main nav.topic-path[aria-label]').count(), 1);
        assert.equal(await page.locator('.site-main a[href^="/studio"],a[href^="/admin"]').count(), 0);
        const readerText = await page.locator('.site-main').innerText();
        assert.ok(!readerText.includes(fixture.prefix + '-unpublished-draft-title'));
        assert.ok(!readerText.includes(fixture.prefix + '-unpublished-draft-body'));
        if (entry.kind === 'chapter') {
          assert.equal(await page.locator('article .rich-content .rich-page').count(), 2,
            'server HTML exposes both published chapter pages with scripts disabled');
          assert.ok(readerText.includes(fixture.prefix + '-published-body'));
        }
      }
      await context.close();
    } finally { await browser.close(); }
  });

test('UI6-SLOT-DOM-01: anonymous SSR projects home and collection default-slot content directly into stone panels',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();

      const home = await page.goto(base + '/');
      assert.equal(home?.status(), 200);
      const homeDom = await page.evaluate(() => {
        const main = document.querySelector('main.site-main');
        const container = main?.firstElementChild;
        const panels = [...(container?.children ?? [])].filter(el =>
          el.matches('section.stone-panel'));
        return {
          mainHasRoute: main?.contains(container),
          panelCount: panels.length,
          directHeadingTags: panels.map(panel =>
            [...panel.querySelectorAll(':scope > .page-title > h1, :scope > h2')].map(el => el.tagName)),
          headings: panels.map(panel =>
            [...panel.querySelectorAll(':scope > .page-title > h1, :scope > h2')].map(el => el.textContent?.trim())),
          hasPublishedSeriesLink: Boolean(panels[0]?.querySelector(
            'ul.reader-list a[href*="/series/"]')),
          authorLinks: main?.querySelectorAll('a[href^="/studio"],a[href^="/admin"]').length,
        };
      });
      assert.equal(homeDom.mainHasRoute, true, 'layout default slot projects route inside main');
      assert.equal(homeDom.panelCount, 2, 'home renders series and updates without a duplicate introduction');
      // The home introduction no longer labels the four series-owned
      // content domains as an independent global section.
      assert.deepEqual(homeDom.directHeadingTags, [['H1'], ['H2']]);
      assert.deepEqual(homeDom.headings, [['シリーズ一覧'], ['更新情報']]);
      assert.equal(homeDom.hasPublishedSeriesLink, true,
        'published series list is inside the first reader panel');
      assert.equal(homeDom.authorLinks, 0, 'SSR never exposes author actions');

      const collection = await page.goto(base + '/series');
      assert.equal(collection?.status(), 200);
      const collectionDom = await page.evaluate(() => {
        const main = document.querySelector('main.site-main');
        const nav = main?.querySelector('nav.topic-path');
        const panel = main?.querySelector('section.stone-panel');
        return {
          mainHasRoute: Boolean(main?.contains(nav) && main?.contains(panel)),
          breadcrumbBeforePanel: nav?.nextElementSibling === panel,
          headingDirect: panel?.querySelector(':scope > .page-title > h1')?.textContent?.trim(),
          listDirect: Boolean(panel?.querySelector(':scope > ul.reader-list')),
          authorLinks: panel?.querySelectorAll('a[href^="/studio"],a[href^="/admin"]').length,
        };
      });
      assert.equal(collectionDom.mainHasRoute, true);
      assert.equal(collectionDom.breadcrumbBeforePanel, true);
      assert.equal(collectionDom.headingDirect, 'シリーズ一覧');
      assert.equal(collectionDom.listDirect, true, 'collection list is a direct slot child');
      assert.equal(collectionDom.authorLinks, 0);
      assert.ok((await page.locator('main.site-main section.stone-panel ul.reader-list').innerText())
        .includes(fixture.prefix + '-world-A'));
      await context.close();
    } finally { await browser.close(); }
  });

test('UI6-SLOT-DOM-02: authenticated memo and Tip editor preserve direct slot projections through hydration',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.addCookies([{
        name: 'eternalia_author', value: fixture.authorToken,
        url: base, httpOnly: true, sameSite: 'Lax',
      }]);
      const page = await context.newPage();
      const memoResponse = await page.goto(base + ('/admin/series/'+fixture.seriesA+'/memos'));
      assert.equal(memoResponse?.status(), 200);
      await page.locator('main.site-main .memo-grid').waitFor();
      const memoStructure = await page.evaluate(() => {
        const main = document.querySelector('main.site-main');
        const nav = main?.querySelector('nav.topic-path');
        const panel = main?.querySelector('section.stone-panel');
        const grid = panel?.querySelector(':scope > .memo-grid');
        return {
          breadcrumbBeforePanel: nav?.nextElementSibling === panel,
          directHeading: panel?.querySelector(':scope > .page-title > h1')?.textContent?.trim(),
          gridDirect: Boolean(grid),
          sidebarDirect: Boolean(grid?.querySelector(':scope > aside.memo-sidebar')),
          editorDirect: Boolean(grid?.querySelector(':scope > section.memo-editor')),
        };
      });
      assert.deepEqual(memoStructure, {
        breadcrumbBeforePanel: true, directHeading: 'メモ',
        gridDirect: true, sidebarDirect: true, editorDirect: true,
      });
      await selectUiLanguage(page, 'en');
      await page.locator('main.site-main section.stone-panel > .page-title > h1').filter({ hasText: 'Notes' }).waitFor();
      assert.equal(await page.locator('main.site-main section.stone-panel > .memo-grid').count(), 1);

      const tipResponse = await page.goto(await adminEditorUrl(page, base, fixture.tip));
      assert.equal(tipResponse?.status(), 200);
      await page.locator('.editor-layout > .author-reference .reference-trigger').waitFor();
      const editorStructure = await page.evaluate(() => {
        const main = document.querySelector('main.site-main');
        const nav = main?.querySelector('nav.topic-path');
        const panel = main?.querySelector('section.stone-panel');
        const title = panel?.querySelector(':scope > .page-title');
        const grid = panel?.querySelector(':scope > .studio-grid');
        return {
          breadcrumbBeforePanel: nav?.nextElementSibling === (panel?.closest('.editor-layout')??panel),
          titleDirect: Boolean(title?.querySelector('h1')),
          gridDirect: Boolean(grid),
          referenceAlongsidePanel: Boolean(panel?.nextElementSibling?.matches('section.author-reference')),
        };
      });
      assert.deepEqual(editorStructure, {
        breadcrumbBeforePanel: true, titleDirect: true,
        gridDirect: true, referenceAlongsidePanel: true,
      });
      await context.close();
    } finally { await browser.close(); }
  });


test('UX-02/A-RD03: native CardLink keeps one operation surface and stable dimensions',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    const listing = base + '/series/' + fixture.seriesA + '/dictionaries/' + fixture.language;
    const title = fixture.prefix + '-visible-word';
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      await page.goto(listing);
      const card = page.locator('main .domain-list').getByRole('link', { name: title, exact: true });
      await card.waitFor();
      const href = await card.getAttribute('href');
      assert.ok(href.endsWith('/'+fixture.word), href);
      const destination = new URL(href, base).href;
      assert.equal(await card.locator('.card-link-summary').innerText(), '意味未登録');
      assert.equal(await card.locator('a,button,input,select,textarea,[tabindex]').count(), 0);
      assert.equal(await card.evaluate(el => el.parentElement.querySelectorAll('a[href]').length), 1);
      for (const width of [320,390,768,1280]) {
        await page.setViewportSize({width,height:844});
        await card.scrollIntoViewIfNeeded();
        await page.mouse.move(0,0);
        const before = await card.boundingBox();
        assert.ok(before && before.width >= 44 && before.height >= 48);
        assert.ok(await card.evaluate(el => {
          const rect=el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(rect.left+8,rect.top+8)) &&
            document.documentElement.scrollWidth<=document.documentElement.clientWidth+2 &&
            getComputedStyle(el).fontFamily===getComputedStyle(document.body).fontFamily;
        }), 'padding is clickable, text inherits fonts, no horizontal overflow at '+width);
        await card.hover();
        assert.deepEqual(await card.boundingBox(),before,'hover must not shift the card');
        await card.focus();
        assert.deepEqual(await card.boundingBox(),before,'focus must not shift the card');
      }
      for (const action of ['summary','padding','keyboard']) {
        await page.goto(listing);
        await card.waitFor();
        if(action==='summary') await card.locator('.card-link-summary').click();
        else if(action==='padding') await card.click({position:{x:8,y:8}});
        else {await card.focus(); await page.keyboard.press('Enter');}
        await page.waitForURL(destination);
        assert.equal(page.url(),destination,action);
      }
      // Same responsive grid and same native surface for four area links.
      await page.goto(base+'/series/'+fixture.seriesA);
      const grid=page.locator('main .series-areas');
      await grid.waitFor();
      assert.equal(await grid.locator('a.card-link').count(),4);
      for(const width of [320,1280]){
        await page.setViewportSize({width,height:844});
        const layout=await grid.evaluate(el=>({
          wrap:getComputedStyle(el).flexWrap,
          width:el.getBoundingClientRect().width,
          children:[...el.children].map(child=>child.getBoundingClientRect().width),
        }));
        assert.equal(layout.wrap,'wrap');
        const expected=layout.width/(width<768?1:2);
        assert.ok(layout.children.every(value=>Math.abs(value-expected)<2),JSON.stringify(layout));
      }
      await page.goto(base+'/admin');
      assert.equal(await page.locator('main a.card-link').count(),0);
      await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      await page.goto(base+'/admin');
      await page.locator('main a.card-link').first().waitFor();
      assert.deepEqual((await page.locator('main a.card-link').evaluateAll(links=>links.map(link=>link.getAttribute('href')))).sort(),['/admin/masters','/admin/series']);
      await page.goto(base+'/admin/series/'+fixture.seriesA);
      await page.locator('main .admin-areas a.card-link').first().waitFor();
      const adminCards=page.locator('main .admin-areas a.card-link');
      assert.equal(await adminCards.count(),7);
      assert.equal(await page.locator('main a[href^="/studio/order"]').count(),0);
      const seriesRoot='/admin/series/'+encodeURIComponent(fixture.seriesA);
      for(const suffix of ['/memos','/masters/tags']){
        const entry=adminCards.and(page.locator('a[href="'+seriesRoot+suffix+'"]'));
        assert.equal(await entry.count(),1,'canonical series entry '+suffix);
        assert.equal(await entry.locator('a,button,input,select,textarea,[tabindex]').count(),0);
      }
      await context.close();
      const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const touchPage=await touch.newPage();await touchPage.goto(listing);
      await touchPage.locator('main .domain-list').getByRole('link',{name:title,exact:true}).tap({position:{x:8,y:8}});
      await touchPage.waitForURL(destination);await touch.close();
      const ssr=await browser.newContext({javaScriptEnabled:false});
      const ssrPage=await ssr.newPage();await ssrPage.goto(listing);
      await ssrPage.locator('main .domain-list').getByRole('link',{name:title,exact:true}).locator('.card-link-summary').click();
      await ssrPage.waitForURL(destination);await ssr.close();
    } finally {await browser.close();}
  });

test('A-DS12: rendered page honors reduced motion while retaining anchor navigation', {timeout: 60000}, async()=>{
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
    await page.goto(base+'/');
    const anchor=page.locator('.page-top-panel a[href="#top"]');
    await anchor.waitFor();
    const behavior=()=>page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior);
    assert.equal(await behavior(),'smooth');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await behavior(),'auto');
    await anchor.click();
    assert.equal(new URL(page.url()).hash,'#top');
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await behavior(),'smooth');
  }finally{await browser.close();}
});

test('A-DS03/04: actual master action roles retain native behavior and common geometry', {timeout:90000},async()=>{
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const browser=await chromium.launch({headless:true});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const {randomUUID}=await import('node:crypto');
    const group='action-surface-'+randomUUID();
    const api=base+('/api/admin/series/'+fixture.seriesA+'/masters/tags');
    const headers={Origin:base};
    const response=await context.request.post(api,{headers,data:{group:'tip',name:group,order:0}});
    assert.equal(response.status(),201,await response.text());
    const created=await response.json();
    try{
      const page=await context.newPage();await page.goto(base+('/admin/series/'+fixture.seriesA+'/masters/tags'));
      const current=page.locator('tr[data-master="'+created.id+'"]');
      await current.locator('.master-toggle').click();
      const save=current.getByRole('button',{name:/^.+ - .+ - 保存$/});
      const remove=current.getByRole('button',{name:/削除$/});
      const reload=page.getByRole('button',{name:'再読込',exact:true});
      await page.getByRole('button',{name:/新規入力$/}).click();
      const add=page.locator('.master-table').getByRole('button',{name:'保存',exact:true});
      assert.ok(await add.isDisabled());
      const style=locator=>locator.evaluate(el=>{const c=getComputedStyle(el),r=el.getBoundingClientRect();return {w:r.width,h:r.height,padding:c.padding,radius:c.borderRadius,border:c.borderWidth,bg:c.backgroundColor,fg:c.color,edge:c.borderColor,style:c.borderStyle,weight:Number(c.fontWeight),font:c.fontFamily,bodyFont:getComputedStyle(document.body).fontFamily};});
      for(const width of [320,390,768,1280]){
        await page.setViewportSize({width,height:844});
        const [a,b,c,d]=await Promise.all([reload,save,remove,add].map(style));
        for(const s of [a,b,c,d]){
          assert.ok(s.w>=44&&s.h>=44,JSON.stringify(s));
          assert.equal(s.h,a.h);assert.equal(s.padding,(s===a||s===c)?'0px':'8px 12px');assert.equal(s.radius,a.radius);assert.equal(s.border,a.border);assert.equal(s.font,s.bodyFont);
        }
        for(const icon of [a,c])assert.equal(icon.w,44);
        assert.equal(await reload.locator('.bi.bi-arrow-clockwise[aria-hidden="true"]').count(),1);
        for (const outline of [a,c]) {
          assert.equal(outline.bg, 'rgba(0, 0, 0, 0)');
          assert.equal(outline.fg,outline.edge);
        }
        assert.notEqual(b.fg,c.fg);
        assert.notEqual(b.bg,a.bg);
        assert.equal(d.style,'dashed');
        assert.equal(await remove.locator('.bi.bi-trash3[aria-hidden="true"]').count(),1);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2));
      }
      await remove.click();
      const dialog=page.locator('dialog[open]');await dialog.waitFor();
      await dialog.locator('.dialog-actions button').first().click();
      await dialog.waitFor({state:'hidden'});
      const data=await (await context.request.get(api)).json();assert.ok(data.some(x=>x.id===created.id&&x.revision===created.revision));
    }finally{
      const removed=await context.request.delete(api+'/'+created.id,{headers,data:{expectedRevision:created.revision}});
      assert.equal(removed.status(),200,await removed.text());
    }
  }finally{await browser.close();}
});
