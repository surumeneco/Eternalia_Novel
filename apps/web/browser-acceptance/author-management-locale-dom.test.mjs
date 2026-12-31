import { selectUiLanguage } from './ui-language.mjs';
/** CM-08/UI6: live ja/en kind labels and author-only management DOM. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { selectSiblings, orderTitles } from './inline-order.mjs';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
const privateTip = fixture.prefix + '-visible-setting';

test('AUTHOR-L10N-01/02: author management type labels follow live locale without changing fixed scope or authored titles',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable fixture only');
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.addCookies([{
        name: 'eternalia_author', value: fixture.authorToken,
        url: base, httpOnly: true, sameSite: 'Lax',
      }]);
      const page = await context.newPage();

      await page.goto(base + '/admin/series/' + fixture.seriesA + '/publication');
      await page.getByLabel('領域').selectOption('tips');
      const row = page.locator('.publication-row').filter({
        has: page.getByRole('heading', { name: privateTip, exact: true }),
      });
      await row.locator('.publication-date summary').click();
      await row.locator('input[type="datetime-local"]').waitFor();
      const kindLabel = row.locator('.publication-kind');
      assert.match(await kindLabel.innerText(), /^設定$/, 'Japanese Tip label before switching');
      await selectUiLanguage(page, 'en');
      await page.getByRole('heading', { name: 'Publication management' }).waitFor();
      assert.match(await kindLabel.innerText(), /^Setting$/,
        'published content type must react to ja→en without navigation');
      assert.equal(await row.locator('h2').innerText(), privateTip,
        'author-authored Tip title must not be translated');
      await selectUiLanguage(page, 'ja');
      await page.getByRole('heading', { name: '公開管理' }).waitFor();
      assert.match(await kindLabel.innerText(), /^設定$/,
        'published content type must react to en→ja');

      const orderPath='/admin/series/'+fixture.seriesA+'/stories/volumes';
      const nodesResponse=await context.request.get(base+'/api/admin/nodes');
      assert.equal(nodesResponse.status(),200);
      const parentTitle=(await nodesResponse.json()).find(n=>n.id===fixture.seriesA).draft.title;
      await page.goto(base+orderPath);
      await selectSiblings(page,fixture.seriesA);
      const scope=page.locator('main .topic-path a[href="/admin/series/'+fixture.seriesA+'"]');
      const active=page.locator('.kind-navigation a[aria-current=page]');
      const series=page.locator('main .topic-path a[href="/admin/series"]');
      const down=page.locator('.adjacent-order-actions button').nth(1);
      assert.equal(await scope.innerText(),parentTitle);
      assert.equal(await active.innerText(),'編');
      assert.equal(await series.innerText(),'シリーズ');
      assert.match(await down.getAttribute('aria-label'),/を下へ移動$/);
      const titles=orderTitles(page);
      const before=await titles.allInnerTexts();
      assert.equal(await page.locator('main select[data-parent-filter]').count(),0,'scope is fixed by the route');
      await selectUiLanguage(page,'en');
      await page.getByRole('heading',{name:'Arc',exact:true}).waitFor();
      assert.equal(await scope.innerText(),parentTitle);
      assert.equal(await active.innerText(),'Arc');
      assert.equal(await series.innerText(),'Series');
      assert.match(await down.getAttribute('aria-label'),/ move down$/);
      assert.equal(new URL(page.url()).pathname,orderPath,'locale switch must preserve series, parent and kind');
      assert.deepEqual(await titles.allInnerTexts(),before,'locale switch must preserve sibling identities and order');
      await selectUiLanguage(page,'ja');
      await page.getByRole('heading',{name:'編',exact:true}).waitFor();
      assert.equal(await scope.innerText(),parentTitle);
      assert.equal(await active.innerText(),'編');
      assert.equal(await series.innerText(),'シリーズ');
      assert.match(await down.getAttribute('aria-label'),/を下へ移動$/);
      assert.deepEqual(await titles.allInnerTexts(),before);
      await context.close();
    } finally { await browser.close(); }
  });

test('AUTHOR-DOM-01: anonymous visits to author management routes render auth boundaries but not internal content',
  { timeout: 120_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'));
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext();
      for (const [path, expectedPath, heading] of [
        ['/admin/series/' + fixture.seriesA + '/publication', '/login', 'ログイン'],
        ['/admin/series/' + fixture.seriesA + '/stories/volumes', '/login', 'ログイン'],
      ]) {
        // Both canonical admin routes redirect unauthenticated visitors.
        const page = await context.newPage();
        const response = await page.goto(base + path);
        assert.equal(response?.status(), 200, path + ' public login shell');
        await page.waitForURL(url => url.pathname === expectedPath);
        const panel = page.locator('main.site-main section.stone-panel');
        await panel.getByRole('heading', { name: heading, exact: true }).waitFor();
        await panel.getByRole('link', { name: 'Discordでログイン', exact: true }).waitFor();
        assert.equal(await page.locator('main.site-main nav.topic-path[aria-label]').count(), 1);
        assert.equal(await page.locator('main.site-main section.stone-panel').count(), 1);
        assert.equal(await page.locator('.publication-filters, .grid-filters').count(), 0);
        assert.equal(await page.locator('.publication-row, .admin-node-grid tbody tr').count(), 0);
        assert.ok(!(await page.locator('main').innerText()).includes(privateTip),
          path + ' must not disclose author node titles');
        await page.close();
      }
      const response = await context.request.get(base + '/api/admin/nodes');
      assert.equal(response.status(), 401, 'anonymous author API must remain protected');
      await context.close();
    } finally { await browser.close(); }
  });

test('AUTHOR-DOM-02: publication and ordering screens compose shell/panel and fit 320–1280px',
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
      for (const path of ['/admin/series/' + fixture.seriesA + '/publication', '/admin/series/' + fixture.seriesA + '/stories/volumes']) {
        const response = await page.goto(base + path);
        assert.equal(response?.status(), 200);
        const data = path.endsWith('publication') ? '.publication-row' : '.admin-node-grid tbody tr';
        await page.locator(data).first().waitFor();
        const dom = await page.evaluate(() => {
          const main = document.querySelector('main.site-main');
          const nav = main?.querySelector('nav.topic-path');
          const panel = main?.querySelector('section.stone-panel');
          return {
            landmarks: Boolean(document.querySelector('header.site-header') &&
              document.querySelector('aside.site-aside') && document.querySelector('footer.site-footer') && main),
            labelledNav: Boolean(nav?.getAttribute('aria-label')),
            navBeforePanel: nav?.parentElement === panel?.parentElement && nav?.nextElementSibling === panel,
            panelCount: main?.querySelectorAll('section.stone-panel').length,
            headings: main?.querySelectorAll('section.stone-panel h1').length,
          };
        });
        assert.equal(dom.landmarks, true, path + ' shell landmarks');
        assert.equal(dom.labelledNav, true, path + ' semantic path');
        assert.equal(dom.navBeforePanel, true, path + ' breadcrumb before content panel');
        assert.equal(dom.panelCount, 1, path + ' one panel');
        assert.equal(dom.headings, 1, path + ' one page heading');
        for (const width of [320, 390, 768, 1280]) {
          await page.setViewportSize({ width, height: 844 });
          const size = await page.evaluate(() => ({
            client: document.documentElement.clientWidth,
            scroll: document.documentElement.scrollWidth,
          }));
          assert.ok(size.scroll <= size.client + 2,
            path + ' at ' + width + 'px horizontal overflow ' + JSON.stringify(size));
        }
      }
      await context.close();
    } finally { await browser.close(); }
  });
