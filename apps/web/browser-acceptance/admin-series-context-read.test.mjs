import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { observeAdminSeriesContextRead } from './admin-series-context-read-observer.mjs';

test('A-BE01: author series context uses only requested name and preserves authorization', { timeout: 120000 }, async () => {
  const result = await observeAdminSeriesContextRead();
  assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
});

test('A-IA03: series management home hides unavailable context and actions, then restores only the requested series', { timeout: 120000 }, async () => {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  const base = process.env.HTTP_BASE_URL;
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 320, height: 844 } });
    await ctx.addCookies([{ name: 'eternalia_author', value: fixture.authorToken, url: base, httpOnly: true, sameSite: 'Lax' }]);
    const title = 'series-home-' + randomUUID();
    const created = await ctx.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base }, data: { kind: 'series', parentId: null, content: { title, body: '', details: {} } },
    });
    assert.equal(created.status(), 201, await created.text());
    const { id } = await created.json();
    const root = '/admin/series/' + id;
    const contextPath = '/api/admin/series/' + id + '/context';
    const getContext = async () => {
      const response = await ctx.request.get(base + contextPath);
      assert.equal(response.status(), 200);
      return response.json();
    };
    assert.deepEqual(await getContext(), { id, name: title });
    const page = await ctx.newPage();
    const actions = page.locator('main .page-title a, main .admin-areas a');
    const hidden = async () => {
      assert.equal(await actions.count(), 0);
      assert.ok(!(await page.locator('main').innerText()).includes(title));
    };
    const recovered = async () => {
      await page.locator('main h1').filter({ hasText: title }).waitFor();
      await page.waitForFunction(() => document.querySelectorAll('main .admin-areas a').length === 7);
      assert.equal(await page.locator('main h1').innerText(), title);
      assert.equal(await page.locator('main .page-title a').count(), 1);
      assert.equal(await page.locator('main .page-title a').getAttribute('href'), root+'/edit');
      assert.ok((await page.locator('main .page-title a').getAttribute('aria-label')).includes(title));
      const actual = await page.locator('main .admin-areas a').evaluateAll(links => links.map(link => new URL(link.href).pathname).sort());
      assert.deepEqual(actual, ['stories','settings','dictionaries','timeline','publication','memos','masters/tags'].map(suffix => root + '/' + suffix).sort());
    };
    let failures = 0;
    const pattern = '**' + contextPath;
    await page.route(pattern, route => { failures++; return route.fulfill({ status: 503, contentType: 'application/json', body: '{"statusCode":503}' }); });
    // SSR fetches context on the server and cannot be intercepted by page.route.
    // Exercise a real hydrated Nuxt navigation so the injected fault reaches the client fetch.
    assert.equal((await page.goto(base + '/admin/series')).status(), 200);
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    const target = page.locator('main a[href="'+root+'"]');
    await target.waitFor();
    await target.click();
    await page.waitForURL(base + root);
    await page.waitForFunction(() => Boolean(document.querySelector('main [role=alert] button')));
    assert.ok(failures > 0, 'client context request was not intercepted');
    const retry = page.locator('main [role=alert] button').filter({ hasText: '再試行' });
    await retry.waitFor();
    await hidden();
    await page.unroute(pattern);
    await retry.click();
    await recovered();
    assert.deepEqual(await getContext(), { id, name: title });

    const missing = randomUUID();
    assert.equal((await page.goto(base + '/admin/series/' + missing)).status(), 200);
    await page.locator('main [role=alert]').waitFor();
    await hidden();
    assert.equal(await page.locator('main [role=alert] button').count(), 0);
    assert.deepEqual(await getContext(), { id, name: title });
  } finally {
    await browser.close();
  }
});
