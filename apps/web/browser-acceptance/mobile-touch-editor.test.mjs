import { adminEditorUrl } from './admin-editor-url.mjs';
/**
 * Exploratory browser acceptance: Chromium mobile/touch emulation, not a
 * physical Android device or real operating-system Japanese IME conversion.
 * Uses the same explicitly disposable PostgreSQL fixture as the alpha suite.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback app required');

async function authorContext(browser, width = 390) {
  const context = await browser.newContext({
    viewport: { width, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2,
  });
  await context.addCookies([{
    name: 'eternalia_author', value: fixture.authorToken, url: base,
    httpOnly: true, sameSite: 'Lax',
  }]);
  return context;
}

async function createDraftChapter(context) {
  const response = await context.request.post(base + '/api/admin/nodes', {
    headers: { Origin: base },
    data: {
      kind: 'chapter', parentId: fixture.part,
      content: {
        title: fixture.prefix + '-mobile-touch-chapter',
        body: '前漢字後', details: {},
      },
    },
  });
  assert.equal(response.status(), 201, await response.text());
  return (await response.json()).id;
}

test('touch toolbar preserves selected Japanese text and separates draft from publication',
  { timeout: 90_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const author = await authorContext(browser);
      try {
        const chapter = await createDraftChapter(author);
        const page = await author.newPage();
        await page.goto(await adminEditorUrl(page, base, chapter));
        const editor = page.getByRole('textbox', { name: '本文', exact: true });
        const ruby = page.getByRole('button', { name: '選択文字にルビを付ける' });
        const marker = page.getByRole('button', { name: 'ページを追加',exact:true });
        await editor.waitFor();
        assert.equal(await editor.inputValue(), '前漢字後');

        await editor.evaluate(el => { el.focus(); el.setSelectionRange(1, 3); });
        await ruby.tap();
        assert.equal(await editor.inputValue(), '前｜漢字《よみ》後',
          'touch insertion must wrap the selected base text, not a collapsed cursor');
        assert.equal(await editor.evaluate(el => document.activeElement === el), true,
          'touch toolbar must restore focus to the manuscript');
        assert.equal(await editor.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), 'よみ',
          'touch toolbar must focus the reading placeholder for immediate input');
        await editor.pressSequentially('かんじ');
        assert.equal(await editor.inputValue(), '前｜漢字《かんじ》後');

        // A simulated composition pair is a DOM race probe, not native IME evidence.
        await editor.dispatchEvent('compositionstart');
        assert.equal(await ruby.isDisabled(), true, 'do not insert during composition');
        assert.equal(await marker.isDisabled(), true, 'do not insert markers during composition');
        await editor.dispatchEvent('compositionend');
        assert.equal(await marker.isEnabled(), true);
        const firstPage = await editor.inputValue();
        await marker.tap();
        await page.getByRole('button', { name: 'このページの後に追加' }).tap();
        assert.equal(await editor.inputValue(), '', 'new page begins empty');
        await editor.fill('二頁');
        await page.getByRole('button', { name: '前のページ' }).tap();
        assert.equal(await editor.inputValue(), firstPage,
          'touch page navigation must preserve the ruby page');
        await page.getByRole('button', { name: '次のページ' }).tap();
        assert.equal(await editor.inputValue(), '二頁');

        await page.getByRole('button', { name: '下書きを保存' }).tap();
        await page.getByText('下書きを保存しました。').waitFor();
        let publicResponse = await author.request.get(base + '/api/public/items/' + chapter);
        assert.equal(publicResponse.status(), 404, 'a saved mobile draft is not public');
        // Every editor now owns its publication state; the batch grid is an optional bulk entrypoint.
        await page.getByRole('button', { name: '今すぐ公開', exact: true }).tap();
        const confirmation = page.locator('dialog.eternalia-dialog[open]');
        await confirmation.waitFor();
        await confirmation.getByRole('button', { name: '今すぐ公開', exact: true }).tap();
        await page.getByText('公開しました。').waitFor();
        publicResponse = await author.request.get(base + '/api/public/items/' + chapter);
        assert.equal(publicResponse.status(), 200, 'published chapter must be visible to readers');
        assert.deepEqual((await publicResponse.json()).content.pages, [firstPage, '二頁']);
        await page.goto(await adminEditorUrl(page, base, chapter));
        assert.equal(await editor.inputValue(), firstPage, 'first page survives reload');
        await page.getByRole('button', { name: '次のページ' }).tap();
        assert.equal(await editor.inputValue(), '二頁', 'second page survives reload');
      } finally { await author.close(); }
    } finally { await browser.close(); }
  });

test('story, setting, dictionary and timeline author editors fit 320px and 390px touch viewports',
  { timeout: 90_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const author = await authorContext(browser, 320);
      try {
        const page = await author.newPage();
        for (const width of [320, 390]) {
          await page.setViewportSize({ width, height: 780 });
          for (const [kind, id] of [
            ['chapter', fixture.chapter], ['tipSection', fixture.section],
            ['word', fixture.word], ['event', fixture.event],
          ]) {
            await page.goto(await adminEditorUrl(page, base, id));
            const editor = page.getByRole('textbox', { name: {word:'綴り',event:'概要',tipSection:'項目本文',chapter:'本文'}[kind], exact: true });
            await editor.waitFor();
            const dimensions = await page.evaluate(() => ({
              viewport: document.documentElement.clientWidth,
              content: document.documentElement.scrollWidth,
            }));
            assert.ok(dimensions.content <= dimensions.viewport + 2,
              kind + ' overflow at ' + width + 'px: ' + JSON.stringify(dimensions));
            assert.equal(await editor.isVisible(), true, kind + ' editing field hidden at ' + width);
            const save = page.getByRole('button', { name: '下書きを保存' });
            assert.equal(await save.isVisible(), true, kind + ' save action hidden at ' + width);
            assert.equal(await save.isEnabled(), true, kind + ' save action disabled at ' + width);
          }
        }
      } finally { await author.close(); }
    } finally { await browser.close(); }
  });

test('reader shell preserves runtime colors and mobile navigation for keyboard and touch',
  { timeout: 60_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const reader = await browser.newContext({
        viewport: { width: 320, height: 780 }, isMobile: true, hasTouch: true,
      });
      try {
        const page = await reader.newPage();
        const response = await page.goto(base + '/series/' + fixture.seriesA + '/stories');
        assert.equal(response?.status(), 200);
        const styles = await page.evaluate(() => {
          const header = document.querySelector('.site-header');
          const panel = document.querySelector('.stone-panel');
          if (!header || !panel) throw new Error('reader shell is incomplete');
          return {
            header: getComputedStyle(header).backgroundColor,
            panel: getComputedStyle(panel).backgroundColor,
            background: getComputedStyle(document.body).backgroundImage,
            width: document.documentElement.scrollWidth,
            viewport: document.documentElement.clientWidth,
          };
        });
        assert.equal(styles.header, 'rgb(0, 191, 255)', 'retained sky-blue header role');
        assert.equal(styles.panel, 'rgb(38, 38, 38)', 'retained dark stone-panel role');
        assert.match(styles.background, /linear-gradient/i, 'sky-to-grass background required');
        assert.ok(styles.background.includes('rgb(63, 111, 127)') &&
          styles.background.includes('rgb(0, 63, 21)'),
          'retain the approved gradient endpoints');
        assert.ok(styles.width <= styles.viewport + 2, 'reader shell must fit the phone viewport');

        const menu = page.locator('.nav-toggle');
        const nav = page.locator('#global-navigation');
        assert.equal(await menu.isVisible(), true);
        assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        assert.equal(await nav.isVisible(), false);
        await menu.focus();
        await menu.press('Enter');
        assert.equal(await menu.getAttribute('aria-expanded'), 'true',
          'keyboard activation should expand the mobile nav');
        assert.equal(await nav.isVisible(), true);
        await menu.press('Enter');
        assert.equal(await menu.getAttribute('aria-expanded'), 'false',
          'keyboard activation should collapse the mobile nav');

        await menu.tap();
        assert.equal(await menu.getAttribute('aria-expanded'), 'true');
        await nav.locator('a[href="/series/' + fixture.seriesA + '/dictionaries"]').tap();
        await page.waitForURL(base + '/series/' + fixture.seriesA + '/dictionaries');
        assert.equal(await menu.getAttribute('aria-expanded'), 'false',
          'touch navigation should close after a route transition');
      } finally { await reader.close(); }
    } finally { await browser.close(); }
  });

test('Chromium touch editor enforces GB4/GB5 fallback without Intl.Segmenter',
  { timeout: 90_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const author = await authorContext(browser);
      try {
        const chapter = await createDraftChapter(author);
        const page = await author.newPage();
        await page.addInitScript(() => {
          Object.defineProperty(Intl, 'Segmenter', { configurable: true, value: undefined });
        });
        await page.goto(await adminEditorUrl(page, base, chapter));
        assert.equal(await page.evaluate(() => typeof Intl.Segmenter), 'undefined');
        const editor = page.getByRole('textbox', { name: '本文', exact: true });
        const marker = page.getByRole('button', { name: '選択文字にルビを付ける' });
        await editor.waitFor();

        await editor.fill('前か\u3099後');
        await editor.evaluate(el => { el.focus(); el.setSelectionRange(2, 2); });
        await marker.tap();
        assert.equal(await editor.inputValue(), '前か\u3099後',
          'ruby fallback must still reject insertion inside a kana combining cluster');

        await editor.fill('前\n\u3099後');
        await editor.evaluate(el => { el.focus(); el.setSelectionRange(2, 2); });
        await marker.tap();
        assert.equal(await editor.inputValue(), '前\n｜文字《よみ》\u3099後',
          'ruby fallback must allow an insertion at the LF/combining-mark boundary');
      } finally { await author.close(); }
    } finally { await browser.close(); }
  });

test('Chromium touch editor respects Unicode fallback boundaries across scripts',
  { timeout: 90_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const author = await authorContext(browser);
      try {
        const chapter = await createDraftChapter(author);
        const page = await author.newPage();
        await page.addInitScript(() => {
          Object.defineProperty(Intl, 'Segmenter', { configurable: true, value: undefined });
        });
        await page.goto(await adminEditorUrl(page, base, chapter));
        assert.equal(await page.evaluate(() => typeof Intl.Segmenter), 'undefined');
        const editor = page.getByRole('textbox', { name: '本文', exact: true });
        const marker = page.getByRole('button', { name: '選択文字にルビを付ける' });
        await editor.waitFor();

        const cases = [
          { name: 'ZWNJ inside', source: '前a\u200Cb後', offset: 2, permitted: false },
          { name: 'ZWNJ after', source: '前a\u200Cb後', offset: 3, permitted: true },
          { name: 'Prepend inside', source: '前\u0600\u0627後', offset: 2, permitted: false },
          { name: 'Prepend after', source: '前\u0600\u0627後', offset: 3, permitted: true },
          { name: 'Indic inside', source: '前क्ष後', offset: 3, permitted: false },
          { name: 'Indic after', source: '前क्ष後', offset: 4, permitted: true },
          { name: 'non-emoji ZWJ after', source: '前a\u200Db後', offset: 3, permitted: true },
          { name: 'emoji ZWJ inside', source: '前👩\u200D💻後', offset: 4, permitted: false },
        ];
        for (const scenario of cases) {
          await editor.fill(scenario.source);
          await editor.evaluate((el, index) => {
            el.focus();
            el.setSelectionRange(index, index);
          }, scenario.offset);
          await marker.tap();
          const expected = scenario.permitted
            ? scenario.source.slice(0, scenario.offset) + '｜文字《よみ》' +
              scenario.source.slice(scenario.offset)
            : scenario.source;
          assert.equal(await editor.inputValue(), expected, scenario.name);
        }
      } finally { await author.close(); }
    } finally { await browser.close(); }
  });

test('MANUSCRIPT-UX-01/02/03: chapter writing surface has readable width and mobile fit without leaking style to other editors',
  { timeout: 120_000 }, async () => {
    const browser = await chromium.launch({ headless: true });
    try {
      const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await desktop.addCookies([{
        name: 'eternalia_author', value: fixture.authorToken, url: base,
        httpOnly: true, sameSite: 'Lax',
      }]);
      const page = await desktop.newPage();
      await page.goto(await adminEditorUrl(page, base, fixture.chapter));
      const chapter = page.getByRole('textbox', { name: '本文', exact: true });
      await chapter.waitFor();
      assert.equal(await page.locator('textarea.manuscript-body').count(), 1,
        'the long-form chapter editor needs a dedicated writing-surface contract');
      const metrics = await chapter.evaluate(el => {
        const style = getComputedStyle(el);
        const parent = el.closest('.studio-editor');
        return {
          width: el.getBoundingClientRect().width,
          height: el.getBoundingClientRect().height,
          parentWidth: parent?.getBoundingClientRect().width ?? 0,
          lineHeight: Number.parseFloat(style.lineHeight),
          fontSize: Number.parseFloat(style.fontSize),
          fontFamily: style.fontFamily,
          bodyFontFamily: getComputedStyle(document.body).fontFamily,
          fontWeight: Number.parseFloat(style.fontWeight),
        };
      });
      assert.ok(metrics.width <= Math.min(800, metrics.parentWidth),
        'manuscript line length must be capped within the editor panel: ' + JSON.stringify(metrics));
      assert.ok(metrics.height >= 420, 'long manuscript should have a substantial editing height');
      assert.ok(metrics.lineHeight >= metrics.fontSize * 1.9,
        'manuscript line spacing should be visibly greater than standard inputs');
      assert.equal(metrics.fontFamily, metrics.bodyFontFamily,
        'manuscript font must inherit the platform default rather than choosing a family');
      assert.ok(metrics.fontWeight <= 500,
        'form label emphasis must not turn the chapter prose itself bold');
      for (const width of [320, 390]) {
        await page.setViewportSize({ width, height: 780 });
        const visible = await chapter.evaluate(el => ({
          documentWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          inputWidth: el.getBoundingClientRect().width,
          inputVisible: getComputedStyle(el).visibility !== 'hidden',
        }));
        assert.ok(visible.documentWidth <= visible.clientWidth + 2,
          width + 'px document overflow: ' + JSON.stringify(visible));
        assert.ok(visible.inputWidth <= visible.clientWidth && visible.inputVisible,
          'chapter textarea must fit the device viewport');
        assert.equal(await page.getByRole('button', { name: '下書きを保存' }).isVisible(), true);
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(await adminEditorUrl(page, base, fixture.section));
      const other = page.getByRole('textbox', { name: '項目本文', exact: true });
      await other.waitFor();
      assert.equal(await page.locator('textarea.manuscript-body').count(), 0,
        'other editing domains must retain their existing controls');
      assert.ok(await other.isVisible());
      await desktop.close();
    } finally { await browser.close(); }
  });

test('W09 N09/N36: the first chapter save retains inserted pages, ruby and literal page markers', {timeout:45000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser,390);
    const page=await author.newPage();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/chapter/'+fixture.part);
    const form=page.locator('form.create-form');
    await form.waitFor();
    const editor=form.locator('textarea.manuscript-body');
    assert.equal(await editor.count(),1);
    const title=fixture.prefix+'-multi-chapter';
    const text='前｜漢字《かんじ》👨‍👩‍👧後[[page]]末';
    await editor.fill(text);
    const opener=form.getByRole('button',{name:'ページを追加',exact:true});
    const split=async()=>{
      await opener.tap();
      await form.getByRole('button',{name:'カーソル位置で分割',exact:true}).tap();
    };
    const at=async i=>editor.evaluate((el,n)=>{el.focus();el.setSelectionRange(n,n);},i);
    const pages=form.locator('.page-controls select');
    for(const offset of [2,text.indexOf('👨')+2]){
      await at(offset);await split();
      assert.equal(await pages.locator('option').count(),1);
      assert.equal(await editor.inputValue(),text);
    }
    await at(text.indexOf('後'));
    await editor.dispatchEvent('compositionstart');
    assert.equal(await opener.isDisabled(),true);
    await editor.dispatchEvent('compositionend');
    await at(text.indexOf('後'));
    await split();
    assert.equal(await editor.inputValue(),'後[[page]]末');
    assert.equal(await editor.evaluate(el=>el.selectionStart),0);
    await pages.selectOption('0');
    assert.equal(await editor.inputValue(),'前｜漢字《かんじ》👨‍👩‍👧');
    await opener.tap();
    await form.getByRole('button',{name:'末尾にページを追加',exact:true}).tap();
    assert.equal(await pages.inputValue(),'2');
    await editor.fill('末尾');
    await pages.selectOption('0');
    await at(0);await split();
    assert.equal(await pages.inputValue(),'1');
    assert.equal(await editor.inputValue(),'前｜漢字《かんじ》👨‍👩‍👧');
    await form.locator('input[data-field="title"]').first().fill(title);
    const created=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===base+'/api/admin/nodes');
    await form.locator('button[type="submit"]').tap();
    const response=await created;assert.equal(response.status(),201,await response.text());
    const {id}=await response.json();
    await page.waitForURL(await adminEditorUrl(page,base,id));
    const drafts=await (await author.request.get(base+'/api/admin/nodes')).json();
    const node=drafts.find(n=>n.id===id);
    assert.deepEqual(node.draft.pages,['','前｜漢字《かんじ》👨‍👩‍👧','後[[page]]末','末尾']);
    assert.equal(node.published,null);
    assert.equal((await author.request.get(base+'/api/public/items/'+id)).status(),404);
    await page.reload();
    await page.locator('textarea.manuscript-body').waitFor();
    await page.locator('.page-controls select').selectOption('1');
    const body=page.locator('textarea.manuscript-body');
    await body.evaluate(el=>{el.focus();el.setSelectionRange(1,1);});
    await page.getByRole('button',{name:'ページを追加',exact:true}).tap();
    await page.getByRole('button',{name:'カーソル位置で分割',exact:true}).tap();
    assert.equal(await body.inputValue(),'｜漢字《かんじ》👨‍👩‍👧');
    assert.equal(await page.locator('.page-controls option').count(),5);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }finally{await browser.close();}
});

test('W09 N09: create a language with ordered characters and parts of speech in one save', async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser);
    const page=await author.newPage();
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/language/'+fixture.seriesA);
    const form=page.locator('form.create-form');
    await form.waitFor();
    assert.equal(await form.locator('.language-structure').count(),1);
    await form.locator('input[data-field="title"]').first().fill(fixture.prefix+'-language-create');
    await form.getByRole('button',{name:'文字を追加',exact:true}).first().tap();
    await form.locator('input[data-field="glyph"]').fill('α');
    await form.getByRole('button',{name:'品詞を追加',exact:true}).first().tap();
    await form.locator('button[type="submit"]').tap();
    const pos=form.locator('input[data-field="class-name"]');
    assert.equal(await pos.getAttribute('aria-invalid'),'true');
    await pos.fill('名詞');
    const created=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===base+'/api/admin/nodes');
    await form.locator('button[type="submit"]').tap();
    const response=await created;assert.equal(response.status(),201,await response.text());
    const {id}=await response.json();
    await page.waitForURL(await adminEditorUrl(page,base,id));
    await page.reload();
    await page.locator('.language-structure').waitFor();
    assert.equal(await page.locator('input[data-field="glyph"]').inputValue(),'α');
    assert.equal(await page.locator('input[data-field="class-name"]').inputValue(),'名詞');
    assert.equal((await author.request.get(base+'/api/public/items/'+id)).status(),404);
  }finally{await browser.close();}
});

test('W09 N09: pending creation locks fields, failed saves retain the entire draft', {timeout:45000}, async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser,390);
    for(const [kind,parent] of [['chapter',fixture.part],['language',fixture.seriesA]]){
      const page=await author.newPage();
      await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/'+kind+'/'+parent);
      const form=page.locator('form.create-form');
      const title=form.locator('input[data-field="title"]').first();
      await title.fill(fixture.prefix+'-pending-'+kind);
      if(kind==='language')await form.getByRole('button',{name:'文字を追加',exact:true}).first().tap();
      const field=form.locator(kind==='language'?'input[data-field="glyph"]':'textarea.manuscript-body');
      await field.fill('原稿');
      const pending=Promise.withResolvers(),release=Promise.withResolvers();
      await page.route('**/api/admin/nodes',async route=>{
        pending.resolve();
        await release.promise;
        await route.fulfill({status:400,json:{message:'検証用の保存拒否'}});
      });
      await form.locator('button[type="submit"]').tap();
      await pending.promise;
      try {
        assert.equal(await field.isDisabled(),true,kind);
        assert.equal(await title.isDisabled(),true);
      } finally { release.resolve(); }
      await page.locator('main [role="alert"]').first().waitFor();
      assert.equal(await field.isEnabled(),true);
      assert.equal(await field.inputValue(),'原稿');
      assert.equal(await title.inputValue(),fixture.prefix+'-pending-'+kind);
      await page.close();
    }
  }finally{await browser.close();}
});

test('W09 N36: splitting after a Windows line break preserves the stored line endings', async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser);
    const response=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{
      kind:'chapter',parentId:fixture.part,content:{title:fixture.prefix+'-crlf',pages:['A\r\nB\r\nCD'],details:{}}}});
    assert.equal(response.status(),201,await response.text());
    const {id}=await response.json();
    const page=await author.newPage();
    await page.goto(await adminEditorUrl(page,base,id));
    const body=page.locator('textarea.manuscript-body');
    assert.equal(await body.inputValue(),'A\nB\nCD');
    await body.evaluate(el=>{el.focus();el.setSelectionRange(5,5);});
    await page.getByRole('button',{name:'ページを追加',exact:true}).tap();
    await page.getByRole('button',{name:'カーソル位置で分割',exact:true}).tap();
    assert.equal(await body.inputValue(),'D');
    await page.locator('.page-controls select').selectOption('0');
    assert.equal(await body.inputValue(),'A\nB\nC');
    await page.getByRole('button',{name:'下書きを保存',exact:true}).tap();
    await page.getByText('下書きを保存しました。',{exact:true}).first().waitFor();
    const drafts=await (await author.request.get(base+'/api/admin/nodes')).json();
    assert.deepEqual(drafts.find(n=>n.id===id).draft.pages,['A\r\nB\r\nC','D']);
  }finally{await browser.close();}
});

test('W09 N09: failed readback opens the saved draft without a second creation', async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const author=await authorContext(browser);
    const page=await author.newPage();
    const title=fixture.prefix+'-retry-read';
    await page.goto(base+'/admin/series/'+fixture.seriesA+'/create/chapter/'+fixture.part);
    const form=page.locator('form.create-form');
    await form.locator('input[data-field="title"]').first().fill(title);
    await form.locator('textarea.manuscript-body').fill('保存済みの原稿');
    const path='**/api/admin/editor-context?*';
    await page.route(path,route=>route.fulfill({status:503,json:{}}));
    const created=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===base+'/api/admin/nodes');
    await form.locator('button[type="submit"]').tap();
    const {id}=await (await created).json();
    await page.locator('main [role="alert"]').first().waitFor();
    assert.equal(await form.count(),0);
    const retry=page.getByRole('link',{name:'作成済みの下書きを開く'});
    assert.equal(await retry.count(),1);
    await page.unroute(path);
    const editUrl=await adminEditorUrl(page,base,id);
    assert.equal(await retry.getAttribute('href'),new URL(editUrl).pathname);
    await retry.scrollIntoViewIfNeeded();
    await Promise.all([page.waitForURL(editUrl),retry.tap()]);
    assert.equal(await page.locator('textarea.manuscript-body').inputValue(),'保存済みの原稿');
    const drafts=await (await author.request.get(base+'/api/admin/nodes')).json();
    assert.equal(drafts.filter(n=>n.draft.title===title).length,1);
  }finally{await browser.close();}
});

test('C25: insertion choices keep their position at the end and never edit on Escape', {timeout:60000}, async()=>{
  const browser=await chromium.launch();
  try {
    const author=await authorContext(browser);
    const chapter=await createDraftChapter(author);
    const page=await author.newPage();
    page.setDefaultTimeout(8000);
    await page.setViewportSize({width:320,height:740});
    await page.goto(await adminEditorUrl(page,base,chapter));
    const toolbar=page.locator('.manuscript-toolbar');
    const add=toolbar.getByRole('button',{name:'ページを追加',exact:true});
    const after=toolbar.getByRole('button',{name:'このページの後に追加',exact:true});
    const append=toolbar.getByRole('button',{name:'末尾にページを追加',exact:true});
    const split=toolbar.getByRole('button',{name:'カーソル位置で分割',exact:true});
    const at=locator=>locator.evaluate(el=>{const r=el.getBoundingClientRect(),base=el.closest('.manuscript-toolbar').getBoundingClientRect();
      return [r.x-base.x,r.y-base.y,r.width,r.height];});
    await add.tap();
    assert.ok(await append.isDisabled());
    const layout=await Promise.all([add,after,append,split].map(at));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.keyboard.press('Escape');
    assert.equal(await add.getAttribute('aria-expanded'),'false');
    assert.equal(await toolbar.locator('option').count(),1);
    assert.ok(await add.evaluate(el=>el===document.activeElement));
    await add.tap();
    await after.tap();
    await toolbar.locator('select').selectOption('0');
    await add.tap();
    assert.ok(await append.isEnabled());
    assert.deepEqual(await Promise.all([add,after,append,split].map(at)),layout);
    await append.tap();
    assert.equal(await toolbar.locator('select').inputValue(),'2');
    await add.tap();
    assert.ok(await append.isDisabled());
    assert.deepEqual(await Promise.all([add,after,append,split].map(at)),layout);
    await page.locator('textarea.manuscript-body').tap();
    assert.equal(await add.getAttribute('aria-expanded'),'false');
  } finally { await browser.close(); }
});

test('C26: preview starts on the edited page and restores the original selection after reading elsewhere', {timeout:60000}, async()=>{
  const browser=await chromium.launch();
  try {
    const author=await authorContext(browser);
    const response=await author.request.post(base+'/api/admin/nodes',{headers:{Origin:base},data:{
      kind:'chapter',parentId:fixture.part,content:{title:fixture.prefix+'-preview-page',pages:['先頭','本文を選択','末尾'],details:{}}}});
    assert.equal(response.status(),201,await response.text());
    const {id}=await response.json();
    const page=await author.newPage();
    page.setDefaultTimeout(10000);
    const edit=await adminEditorUrl(page,base,id);
    await page.goto(edit);
    await page.locator('.page-controls select').selectOption('1');
    const body=page.locator('textarea.manuscript-body');
    await body.evaluate(el=>{el.focus();el.setSelectionRange(1,4,'backward');});
    await page.getByRole('link',{name:'下書きプレビュー'}).tap();
    const top=page.locator('.reading-pages[data-position=top]');
    await top.waitFor();
    assert.equal(await page.locator('.rich-page').innerText(),'本文を選択');
    await top.locator('.page-control-next').tap();
    assert.equal(await page.locator('.rich-page').innerText(),'末尾');
    await page.getByRole('link',{name:'編集に戻る',exact:true}).tap();
    await page.waitForURL(edit);
    await body.waitFor();
    assert.equal(await body.inputValue(),'本文を選択');
    assert.deepEqual(await body.evaluate(el=>[el.selectionStart,el.selectionEnd,el.selectionDirection]),[1,4,'backward']);
  } finally { await browser.close(); }
});
