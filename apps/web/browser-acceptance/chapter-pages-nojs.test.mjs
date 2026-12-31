import { selectUiLanguage } from './ui-language.mjs';
/** WR-02/PB-13: published chapter pages must all be readable in SSR without JS. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('CHAPTER-NOJS-01/02/03: no-JS SSR shows every chapter page; hydration upgrades to pager',
  { timeout: 90_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const url = base + '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter;
      const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
      try {
        const page = await noJs.newPage();
        const response = await page.goto(url);
        assert.equal(response?.status(), 200);
        const sections = page.locator('.rich-content .rich-page');
        assert.equal(await sections.count(), 2,
          'SSR must render every published chapter page, even with JavaScript disabled');
        assert.ok((await sections.first().innerText()).includes(fixture.prefix + '-published-body'));
        assert.equal(await page.locator('.rich-page > .note').count(), 2,
          'fallback reader must identify the order of the pages');
        assert.equal(await page.locator('.reading-pages button').count(), 0,
          'JavaScript-free SSR must not offer dead page navigation controls');
        assert.ok(!(await page.locator('main').innerText()).includes(fixture.prefix + '-unpublished-draft-body'));
      } finally { await noJs.close(); }

      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      try {
        const page = await context.newPage();
        await page.goto(url);
        await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        const next = page.locator('.reading-pages[data-position="bottom"]').getByRole('button', { name: '次のページ' });
        await next.waitFor();
        await page.waitForFunction(() => {
          const next = document.querySelector('.reading-pages button:last-of-type');
          return next && !next.disabled;
        });
        assert.equal(await page.locator('.rich-page').count(), 1,
          'hydrated reader must initially show a single page');
        assert.deepEqual((await page.locator('.reading-page-position').allTextContents()).map(x=>x.trim()), ['1 / 2','1 / 2']);
        await next.click();
        assert.deepEqual((await page.locator('.reading-page-position').allTextContents()).map(x=>x.trim()), ['2 / 2','2 / 2']);
        assert.equal(await page.locator('.rich-page').count(), 1);
        await selectUiLanguage(page, 'en');
        await page.locator('html[lang="en"]').waitFor();
        assert.deepEqual((await page.locator('.reading-page-position').allTextContents()).map(x=>x.trim()), ['2 / 2','2 / 2']);
        assert.equal(await page.getByRole('button', { name: 'Previous page' }).count(), 2);
        assert.ok((await page.locator('main').innerText()).includes(fixture.prefix + '-chapter-A'),
          'locale switch must never translate authored chapter title');
        assert.ok(!(await page.locator('main').innerText()).includes(fixture.prefix + '-unpublished-draft-body'));
      } finally { await context.close(); }
    } finally { await browser.close(); }
  });

test('U11/AC-33: both page controls stay synchronized, large and stable across viewport and boundaries',
  { timeout: 120_000 }, async () => {
    assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
    assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
    const browser = await chromium.launch({ headless: true });
    const author = await browser.newContext();
    await author.addCookies([{ name: 'eternalia_author', value: fixture.authorToken, url: base, httpOnly: true, sameSite: 'Lax' }]);
    const prefix = fixture.prefix + '-pager';
    let series;
    async function create(kind, parentId, suffix, body = '') {
      const r = await author.request.post(base + '/api/admin/nodes', { headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + suffix, body, details: {} } } });
      assert.equal(r.status(), 201, await r.text());
      return (await r.json()).id;
    }
    async function update(id, operation, fields = {}) {
      const r = await author.request.get(base + '/api/admin/nodes');
      assert.equal(r.status(), 200);
      const node = (await r.json()).find(n => n.id === id);
      assert.ok(node);
      const result = await author.request.post(base + '/api/admin/nodes/' + id + '/' + operation,
        { headers: { Origin: base }, data: { expectedRevision: node.revision, ...fields } });
      assert.equal(result.status(), 200, await result.text());
    }
    try {
      series = await create('series', null, '-series');
      const volume = await create('volume', series, '-volume');
      const part = await create('part', volume, '-part');
      const body = Array.from({ length: 3 }, (_, i) => `Pager body ${i + 1}:\n` + 'Long line for actual scrolling.\n'.repeat(65)).join('[[page]]');
      const chapter = await create('chapter', part, '-chapter', body);
      const single = await create('chapter', part, '-single', 'Single page');
      for (const id of [series, volume, part, chapter, single]) await update(id, 'publish');
      const path = base + '/series/' + series + '/stories/' + volume + '/parts/' + part + '/chapters/';
      async function exercise(page, touch, locale) {
        const top = page.locator('.rich-content .reading-pages[data-position="top"]');
        const bottom = page.locator('.rich-content .reading-pages[data-position="bottom"]');
        await top.waitFor(); await bottom.waitFor();
        const prev = nav => nav.getByRole('button', { name: locale === 'en' ? 'Previous page' : '前のページ', exact: true });
        const next = nav => nav.getByRole('button', { name: locale === 'en' ? 'Next page' : '次のページ', exact: true });
        async function state(n) {
          await page.waitForFunction(n => document.querySelector('.rich-body')?.textContent?.trim().startsWith(`Pager body ${n}:`), n);
          assert.deepEqual((await page.locator('.reading-page-position').allTextContents()).map(s => s.trim()), [`${n} / 3`, `${n} / 3`]);
          for (const nav of [top, bottom]) {
            assert.equal((await prev(nav).innerText()).trim(),'');
            assert.equal((await next(nav).innerText()).trim(),'');
            assert.equal(await prev(nav).locator('.bi-chevron-left[aria-hidden="true"]').count(),1);
            assert.equal(await next(nav).locator('.bi-chevron-right[aria-hidden="true"]').count(),1);
            assert.equal(await prev(nav).isDisabled(), n === 1);
            assert.equal(await next(nav).isDisabled(), n === 3);
          }
        }
        async function geometry() {
          return page.locator('.rich-content .reading-pages').evaluateAll(navs => navs.map(nav => {
            const origin = nav.getBoundingClientRect();
            return Array.from(nav.querySelectorAll('button')).map(btn => {
              const r = btn.getBoundingClientRect();
              return [r.x - origin.x, r.y - origin.y, r.width, r.height];
            });
          }));
        }
        const same = (a, b) => a.forEach((row,i) => row.forEach((v,j) => assert.ok(Math.abs(v - b[i][j]) <= 1, 'control surfaces remain aligned')));
        const visible = button => button.evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
        const act = button => touch ? button.tap() : button.click();
        await state(1);
        assert.notEqual(await top.getAttribute('aria-label'), await bottom.getAttribute('aria-label'));
        const initial = await geometry();
        assert.equal(initial.length, 2);
        for (const pair of initial) for (const [, , width, height] of pair) {
          assert.ok(width >= 44 && height >= 48, `control target ${width}x${height}`);
        }
        same(initial[0], initial[1]);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await act(next(bottom)); await state(2);
        assert.ok(await visible(prev(top)), 'upper return must be visible without another scroll');
        same(initial[0], (await geometry())[0]);
        await act(next(bottom)); await state(3);
        assert.ok(await visible(prev(top)));
        same(initial[0], (await geometry())[0]);
        await next(top).evaluate(el => el.click()); await state(3);
        await prev(top).press('Enter'); await state(2);
        await prev(top).press('Enter'); await state(1);
        await prev(bottom).evaluate(el => el.click()); await state(1);
      }
      for (const [width, locale, touch] of [[320,'en',true],[390,'ja',true],[768,'ja',false],[1280,'en',false]]) {
        const ctx = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: touch });
        try {
          const page = await ctx.newPage();
          assert.equal((await page.goto(path + chapter))?.status(), 200);
          if (locale === 'en') await selectUiLanguage(page, 'en');
          await exercise(page, touch, locale);
          await page.goto(path + single);
          await page.locator('.rich-body').waitFor();
          assert.equal(await page.locator('.reading-pages').count(), 0);
        } finally { await ctx.close(); }
      }
      const preview = await author.newPage();
      await preview.goto(base + '/admin/series/' + series + '/stories/chapters/' + chapter + '/preview');
      await exercise(preview, false, 'ja');
    } finally {
      try { if (series) await update(series, 'visibility', { isPublic: false, publicSince: null }); }
      finally { await browser.close(); }
    }
  });
