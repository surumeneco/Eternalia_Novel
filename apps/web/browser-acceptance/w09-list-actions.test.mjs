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
    const target = '/series/' + f.seriesA + '/stories/' + f.volume + '/parts/' + f.part + '/chapters/' + f.chapter;
    const row = page.locator('main .search-result').filter({ has: page.locator('a[href="' + target + '"]') });
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 840 });
      await page.goto(base + '/search?series=' + f.seriesA + '&q=' + f.prefix + '-chapter-A');
      await ready(page);
      await row.waitFor();
      await row.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const link = row.getByRole('link', { name: f.prefix + '-chapter-A', exact: true });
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
        await sidebar.locator('.memo-list button').or(sidebar.getByText('メモはまだありません。', { exact: true })).first().waitFor();
        assert.equal(await sidebar.getByText('条件に一致するメモはありません。', { exact: true }).count(), 0);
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

test('W09 D01: a purpose is required and a memo tag is selectable by ID', async () => {
  const { base, f, browser, author, request } = await openFixture();
  try {
    const root = '/admin/series/' + f.seriesA;
    const page = await author.newPage();
    const name = '無所属-' + crypto.randomUUID();
    await page.goto(base + root + '/masters/tags');
    await page.locator('.master-table-wrap').waitFor();
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.getByRole('button',{name:/新規入力$/}).click();
    await page.getByLabel('新規名称', { exact: true }).fill(name);
    const add = page.getByRole('button', { name: '保存', exact: true });
    assert.equal(await add.isDisabled(),true);
    await page.getByLabel('新規タグ用途').selectOption('memo');
    assert.equal(await add.isEnabled(), true);
    await add.click();
    await page.getByText('項目を追加しました。', { exact: true }).waitFor();
    const tag = (await request('GET', '/api' + root + '/masters/tags')).find(t => t.name === name);
    assert.equal(tag.group, 'memo');
    await page.goto(base + root + '/memos');
    await page.getByRole('button', { name: '新規メモ', exact: true }).click();
    const editor = page.locator('.memo-editor');
    const input=editor.getByRole('combobox',{name:'タグを検索',exact:true});
    await input.fill(name);
    const candidate=editor.getByRole('option',{name,exact:true});
    assert.equal(await candidate.getAttribute('data-candidate-id'),tag.id);
    await input.press('ArrowDown');
    await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
    assert.equal(await editor.locator('.tag-list li').count(),0);
    await input.press('Enter');
    assert.equal(await input.inputValue(),'');
    await editor.getByText(name, {exact:true}).waitFor({ timeout: 4000 });
  } finally { await browser.close(); }
});

test('W09 D03/D04: category templates and word senses survive without an independent body', async () => {
  const { base, browser, author, anon, create, get, request, publish } = await openFixture();
  try {
    const series = await create('series', null, '書庫-' + crypto.randomUUID());
    const noun = crypto.randomUUID();
    const language = await create('language', series, '言語', '概要', {
      wordClasses: JSON.stringify([{ id: noun, name: '名詞', description: '' }]),
    });
    const presets = JSON.stringify([{ title: '節', body: '節の雛形' }]);
    const meanings = JSON.stringify([{ id: crypto.randomUUID(), partOfSpeechId: noun, definition: '語の意味', etymologies: [{ id: crypto.randomUUID(), note: '由来' }] }]);
    await publish(series);
    await publish(language);
    const page = await author.newPage();
    for (const [kind, parent, path, details] of [
      ['category', series, 'settings/categories', { presets }],
      ['word', language, 'dictionaries/words', { meanings }],
    ]) {
      const id = await create(kind, parent, kind, '保存対象外の本文', details);
      const initial = await get(id);
      assert.equal(Object.hasOwn(initial.draft, 'body'), false, kind);
      await request('PATCH', '/api/admin/nodes/' + id, {
        expectedRevision: initial.revision, content: { title: kind + '2', details, body: '変更対象外の本文' },
      });
      await publish(id);
      const saved = await get(id);
      for (const content of [saved.draft, saved.published.value]) {
        assert.equal(Object.hasOwn(content, 'body'), false);
        const key = kind === 'word' ? 'meanings' : 'presets';
        assert.deepEqual(JSON.parse(content.details[key]), JSON.parse(details[key]));
      }
      const response = await anon.request.get(base + '/api/public/items/' + id);
      assert.equal(response.status(), 200);
      const { content } = await response.json();
      assert.equal(Object.hasOwn(content, 'body'), false);
      if (kind === 'word') assert.equal(JSON.parse(content.details.meanings)[0].definition, '語の意味');
      else assert.equal(Object.hasOwn(content.details, 'presets'), false);
      await page.goto(base + '/admin/series/' + series + '/' + path + '/' + id + '/edit');
      const form = page.locator('.studio-editor form');
      await form.locator('input[data-field="title"]').first().waitFor({ timeout: 6000 });
      assert.equal(await form.locator('textarea[rows="14"]').count(), 0);
      assert.ok((await form.locator('textarea').evaluateAll(nodes => nodes.map(n=>n.value))).includes(
        kind === 'word' ? '語の意味' : '節の雛形'));
    }
  } finally { await browser.close(); }
});
