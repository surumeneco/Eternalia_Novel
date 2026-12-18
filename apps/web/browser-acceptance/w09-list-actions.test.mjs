import test from 'node:test';
import assert from 'node:assert/strict';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

test('CM-09 child creation uses the current public parent for the author only', async () => {
  const { base, f, browser, author, anon, ready } = await openFixture();
  try {
    const editor = await author.newPage(), reader = await anon.newPage();
    const story = '/series/' + f.seriesA + '/stories/' + f.volume;
    for (const [path, kind, parent] of [
      [story, 'part', f.volume],
      [story + '/parts/' + f.part, 'chapter', f.part],
      ['/series/' + f.seriesA + '/dictionaries/' + f.language, 'word', f.language],
    ]) {
      const target = '/admin/series/' + f.seriesA + '/create/' + kind + '/' + parent;
      await editor.goto(base + path);
      await editor.locator('main .author-edit-link').waitFor();
      const link = editor.locator('main .author-create-link');
      assert.equal(await link.count(), 1, kind);
      assert.equal(await link.getAttribute('href'), target);
      await link.click();
      await editor.waitForURL(base + target);
      await editor.locator('main .create-form').waitFor();
      await reader.goto(base + path);
      await ready(reader);
      assert.equal(await reader.locator('main .author-create-link').count(), 0);
    }
  } finally { await browser.close(); }
});

test('UX-02 one search result has a single link across its heading, summary, date and padding', async () => {
  const { base, f, browser, anon, ready } = await openFixture();
  try {
    const page = await anon.newPage();
    const target = '/series/' + f.seriesA + '/dictionaries/' + f.language + '/words/' + f.word;
    const row = page.locator('main .search-result').filter({ has: page.locator('a[href="' + target + '"]') });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 840 });
      await page.goto(base + '/search?series=' + f.seriesA + '&q=' + f.prefix + '-visible-word');
      await ready(page);
      await row.waitFor();
      await row.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const link = row.getByRole('link', { name: f.prefix + '-visible-word', exact: true });
      assert.equal(await row.getByRole('link').count(), 1);
      assert.equal(await link.count(), 1);
      const hits = await row.evaluate(el => {
        const anchor = el.querySelector('a');
        const rect = el.getBoundingClientRect();
        const points = [[rect.right - 5, rect.bottom - 5], [rect.left + 5, rect.top + 5]];
        for (const selector of ['.note', '.result-summary', 'time']) {
          const r = el.querySelector(selector).getBoundingClientRect();
          points.push([r.left + r.width / 2, r.top + r.height / 2]);
        }
        return points.map(([x, y]) => document.elementFromPoint(x, y)?.closest('a') === anchor);
      });
      assert.deepEqual(hits, [true, true, true, true, true]);
      if (width === 390) {
        const box = await row.locator('.result-summary').boundingBox();
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      } else {
        await link.focus();
        await page.keyboard.press('Enter');
      }
      await page.waitForURL(base + target);
    }
  } finally { await browser.close(); }
});

test('DS-04 management lists show a reduced-motion skeleton only during loading', async () => {
  const { base, f, browser, author, ready } = await openFixture();
  try {
    const root = '/admin/series/' + f.seriesA;
    for (const [path, api, loaded] of [
      ['/stories/chapters', '**/api/admin/grid/chapter?**', '.admin-node-grid'],
      ['/publication', '**/api' + root + '/publication', '.publication-row'],
      ['/memos', '**/api' + root + '/memos', '.memo-list'],
    ]) {
      const page = await author.newPage();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const { promise, resolve } = Promise.withResolvers();
      await page.route(api, async route => { await promise; await route.continue(); });
      const started = page.waitForRequest(api, { timeout: 10000 });
      try {
        await page.goto(base + root + path);
        await ready(page);
        await started;
        const placeholder = page.locator('main [role="status"][aria-busy="true"] .skeleton-line');
        await placeholder.first().waitFor({ timeout: 3000 });
        assert.equal(await placeholder.first().evaluate(el => getComputedStyle(el).animationName), 'none');
        assert.equal(await page.locator('main ' + loaded).count(), 0);
      } finally { resolve(); }
      if (path === '/memos') {
        const sidebar = page.locator('main .memo-sidebar');
        await sidebar.locator('.memo-list button').or(sidebar.getByText('該当するメモはありません。', { exact: true })).first().waitFor();
      } else {
        await page.locator('main ' + loaded).first().waitFor();
      }
      assert.equal(await page.locator('main .reading-skeleton').count(), 0);
      await page.close();
    }
    const page = await author.newPage();
    await page.route('**/api' + root + '/publication', route => route.fulfill({ status: 403, json: {} }));
    await page.goto(base + root + '/publication');
    await page.locator('main .error-text[role="alert"]').first().waitFor();
    assert.equal(await page.locator('main .reading-skeleton, main .publication-row').count(), 0);
    await page.unroute('**/api' + root + '/publication');
    await page.getByRole('button', { name: '再読込', exact: true }).click();
    await page.locator('main .publication-row').first().waitFor();
  } finally { await browser.close(); }
});
