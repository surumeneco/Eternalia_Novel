import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../tests/generated/reader-contract-driver.mjs';

async function scenario(run) {
  const fixture = await openFixture();
  try {
    const { author, create, base, ready } = fixture;
    const series = await create('series', null, 'Catalog ' + randomUUID());
    const path = '/admin/series/' + series;
    const open = async (suffix, touch = false) => {
      const context = touch ? await fixture.browser.newContext({ hasTouch:true }) : author;
      if (touch) await context.addCookies(await author.cookies());
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      await page.setViewportSize({ width: touch ? 320 : 390, height: 844 });
      await page.goto(base + path + suffix);
      await ready(page);
      return page;
    };
    await run({ ...fixture, series, open, api: '/api' + path });
  } finally { await fixture.browser.close(); }
}

test('C30/C31 continuous selection keeps IME and hierarchy distinct', async () => {
  await scenario(async ({ series, create, request, open, api }) => {
    for (const group of ['tip', 'memo']) for (const name of ['海', '山']) {
      await request('POST', api + '/masters/tags', { group, name, order: 0 });
    }
    const category = await create('category', series, '地形');
    await create('tip', category, '海岸');
    await create('tip', category, '山岳');
    const tip = await open('/create/tip/' + category);
    const memo = await open('/memos', true);
    await memo.getByRole('button', { name: '新規メモ' }).click();
    for (const [page, field, list] of [
      [memo, '.tag-add', '.tag-list'], [tip, '.tag-add', '.tag-list'], [tip, '.related-add', '.related-list'],
    ]) {
      const input = page.locator(field).getByRole('combobox');
      const items = page.locator(list + ' li');
      const options = page.locator(field).getByRole('option');
      await input.fill('海');
      await options.first().waitFor();
      assert.equal(await options.count(), 1);
      if (list === '.related-list') assert.equal(await options.locator('.bi-chevron-right').count(), 1);
      await input.dispatchEvent('compositionstart');
      await input.press('Enter');
      await input.dispatchEvent('compositionend');
      assert.equal(await items.count(), 0);
      await input.press('Enter');
      assert.equal(await items.count(), 1);
      assert.equal(await input.inputValue(), '');
      assert.equal(await input.getAttribute('aria-expanded'), 'true');
      assert.equal(await input.evaluate(el => el === document.activeElement), true);
      assert.match(await options.innerText(), /山/);
      await options.click();
      assert.equal(await items.count(), 2);
      assert.equal(await input.getAttribute('aria-expanded'), 'true');
      if (list === '.related-list') assert.equal(await items.locator('.bi-chevron-right').count(), 2);
      const unlink = items.first().getByRole('button', { name: /海.*解除$/ });
      assert.equal(await unlink.locator('.bi-x-lg').count(), 1);
      // Removing from below the open list must work on the first pointer press.
      if (page === memo) await unlink.tap();
      else await unlink.click();
      await unlink.waitFor({ state: 'detached' });
      assert.equal(await items.count(), 1);
      assert.match(await items.innerText(), /山/);
      await input.click();
      assert.match(await options.innerText(), /海/);
      await input.press('Escape');
      assert.equal(await input.getAttribute('aria-expanded'), 'false');
    }
  });
});

test('C33 create and edit expose a definition for each origin choice without auto-selecting', async () => {
  await scenario(async ({ series, open, create, request, api }) => {
    const pos = randomUUID();
    const language = await create('language', series, 'Language', '', {
      wordClasses: JSON.stringify([{ id: pos, name: 'noun', description: '' }]),
    });
    const senses = definition => ({ meanings: JSON.stringify([{ id: randomUUID(), partOfSpeechId: pos,
      definition, etymologies: [{ id: randomUUID(), note: 'private origin note' }] }]) });
    const word = await create('word', language, 'al', '', senses('空'));
    const target = await create('word', language, 'target', '', senses('目的'));
    for (const suffix of ['/create/word/' + language, '/dictionaries/words/' + target + '/edit']) {
      const page = await open(suffix);
      const row = page.locator('.word-meaning').first();
      await row.getByRole('button', { name: /語源を追加$/ }).first().click();
      const origin = row.locator('.word-origin').last();
      await origin.locator('select').selectOption(language);
      const input = origin.getByRole('combobox', { name: '参照する単語' });
      await input.fill('al');
      const option = origin.getByRole('listbox').getByRole('option');
      assert.match(await option.innerText(), /al\s*-\s*空/);
      await input.press('Enter');
      assert.equal(await input.getAttribute('data-selected-id'), null);
      await input.press('ArrowDown');
      await input.press('Enter');
      assert.equal(await input.getAttribute('data-selected-id'), word);
      assert.equal(await input.inputValue(), 'al');
    }
    const { origins } = await request('GET', api + '/languages/' + language + '/word-input/origins');
    assert.deepEqual(origins.find(item => item.id === word), { id: word, title: 'al', definition: '空', parentId: language });
  });
});

test('C35 initial empty state, cancel and filtered notes keep different actions', async () => {
  await scenario(async ({ open, request, api }) => {
    const page = await open('/memos');
    const sidebar = page.locator('.memo-sidebar'), editor = page.locator('.memo-editor');
    await sidebar.getByText('メモはまだありません。').waitFor();
    await sidebar.getByRole('button', { name: '新規メモ' }).click();
    assert.deepEqual(await editor.locator('form input, form textarea').evaluateAll(els =>
      els.map(el => el.dataset.field || el.type)), ['title', 'search', 'body']);
    await editor.locator('input[data-field=title]').fill('沿岸');
    const cancel = editor.getByRole('button', { name: 'キャンセル', exact: true });
    await cancel.click();
    await page.locator('dialog[open] .dialog-confirm').click();
    assert.equal(await editor.locator('form').count(), 0);
    assert.deepEqual(await request('GET', api + '/memos'), []);
    await request('POST', api + '/memos', { title: '海', body: '海辺', tags: [] });
    await editor.getByRole('button', { name: '再読込' }).click();
    await sidebar.locator('.memo-list button').click();
    await editor.locator('textarea').fill('changed');
    await sidebar.getByRole('searchbox').fill('山');
    await sidebar.getByText('条件に一致するメモはありません。').waitFor();
    await sidebar.getByRole('button', { name: '条件を解除' }).click();
    assert.equal(await editor.locator('textarea').inputValue(), 'changed');
    await cancel.click();
    await page.locator('dialog[open] .dialog-confirm').click();
    await sidebar.locator('.memo-list button').click();
    assert.equal(await editor.locator('textarea').inputValue(), '海辺');
  });
});

test('C35 conflict compares tag names, title and body before a revision-checked overwrite', async () => {
  await scenario(async ({ open, request, api }) => {
    const tag = await request('POST', api + '/masters/tags', { group: 'memo', name: '沿岸', order: 0 });
    const note = await request('POST', api + '/memos', { title: '海', body: '海辺', tags: [] });
    const path = api + '/memos/' + note.id;
    const page = await open('/memos');
    await page.locator('.memo-list button').click();
    const editor = page.locator('.memo-editor'), dialog = page.locator('dialog[open]');
    await editor.locator('textarea').fill('手元の本文');
    const concurrent = await request('PATCH', path, { title: '港', body: '別の本文', tags: [tag.id], expectedRevision: note.revision });
    await editor.locator('[type=submit]').click();
    const review = page.getByRole('button', { name: '最新の下書きを確認' });
    await review.click();
    assert.match(await page.locator('main [role=alert]').first().innerText(), /海/);
    const comparison = await dialog.innerText();
    for (const value of ['海', '港', tag.name, '別の本文', '手元の本文']) assert.ok(comparison.includes(value), value);
    assert.ok(!comparison.includes(tag.id));
    await dialog.getByRole('button', { name: '入力を保持して戻る' }).click();
    assert.equal(await editor.locator('textarea').inputValue(), '手元の本文');
    assert.deepEqual(await request('GET', path), concurrent);
    await review.click();
    const another = await request('PATCH', path, { title: '港', body: '三つ目', tags: [], expectedRevision: concurrent.revision });
    await dialog.locator('.dialog-confirm').click();
    await review.click();
    assert.match(await dialog.innerText(), /三つ目/);
    assert.deepEqual(await request('GET', path), another);
    await dialog.locator('.dialog-confirm').click();
    await page.getByText('メモを保存しました。').waitFor();
    const saved = await request('GET', path);
    assert.equal(saved.revision, another.revision + 1);
    assert.equal(saved.body, '手元の本文');
  });
});

test('C35 restoring older input requires comparison before replacing a more recent note', async () => {
  await scenario(async ({ open, api, request }) => {
    const note = await request('POST', api + '/memos', { title:'浜', body:'本文', tags:[] });
    const page = await open('/memos');
    const input = page.locator('.memo-editor textarea'), dialog = page.locator('dialog[open]');
    await page.locator('.memo-list button').click();
    await input.fill('復元する本文');
    const path = api + '/memos/' + note.id;
    const remote = await request('PATCH', path, { title:note.title, body:'最新の本文', tags:[], expectedRevision:note.revision });
    await page.reload();
    await page.getByRole('button', { name:'入力を復元', exact:true }).click();
    await dialog.getByRole('button', { name:'復元', exact:true }).click();
    assert.equal(await input.inputValue(), '復元する本文');
    await page.getByRole('button', { name:'最新の下書きを確認', exact:true }).click();
    assert.match(await dialog.innerText(), /最新の本文/);
    assert.match(await dialog.innerText(), /復元する本文/);
    await dialog.getByRole('button', { name:'入力を保持して戻る' }).click();
    await page.locator('.memo-editor button[type=submit]').click();
    await dialog.getByRole('button', { name:'上書き保存' }).waitFor();
    assert.deepEqual(await request('GET', path), remote);
    await dialog.locator('.dialog-confirm').click();
    await page.getByText('メモを保存しました。').waitFor();
    assert.equal((await request('GET', path)).body, '復元する本文');
  });
});

for (const delayed of [false, true]) {
  test('C35 session loss dismisses ' + (delayed ? 'a pending' : 'an open') + ' note comparison and blocks further writes', async () => {
    await scenario(async ({ open, api, author, request }) => {
      const note = await request('POST', api + '/memos', { title:'灯台', body:'本文', tags:[] });
      const path = api + '/memos/' + note.id;
      const page = await open('/memos');
      const input = page.locator('.memo-editor textarea'), dialog = page.locator('dialog[open]');
      await page.locator('.memo-list button').click();
      await input.fill('手元の本文');
      await request('PATCH', path, { title:note.title, body:'他の画面のメモ', tags:[], expectedRevision:note.revision });
      const save = page.locator('.memo-editor button[type=submit]');
      await save.click();
      const review = page.getByRole('button', { name:'最新の下書きを確認', exact:true });
      await review.waitFor();
      const writes = [];
      page.on('request', req => {
        if (new URL(req.url()).pathname === path && req.method() !== 'GET') writes.push(req.method());
      });
      let received, release, completed;
      const pending = new Promise(resolve => { received = resolve; });
      const hold = new Promise(resolve => { release = resolve; });
      const done = new Promise(resolve => { completed = resolve; });
      if (delayed) await page.route('**' + path, async route => {
        const response = await route.fetch();
        received();
        await hold;
        await route.fulfill({ response });
        completed();
      });
      await review.click();
      if (delayed) await pending;
      else await dialog.filter({ hasText:'他の画面のメモ' }).waitFor();
      await author.clearCookies();
      await page.evaluate(() => {
        window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted:true }));
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted:true }));
      });
      await page.locator('[data-author-logout]').waitFor({ state:'detached' });
      if (delayed) { release(); await done; }
      await page.waitForFunction(() => !document.querySelector('button[aria-label="新規メモ"]')?.disabled);
      assert.equal(await dialog.count(), 0);
      assert.equal(await page.getByText('他の画面のメモ', { exact:false }).count(), 0);
      assert.equal(await input.inputValue(), '手元の本文');
      assert.equal(await review.isDisabled(), true);
      assert.equal(await save.isDisabled(), true);
      assert.deepEqual(writes, []);
    });
  });
}

test('C36 creation, duplicate and protected tag results belong to their target row', async () => {
  await scenario(async ({ open, series, create, api, request, publish, get }) => {
    const tags = api + '/masters/tags';
    const used = await request('POST', tags, { group: 'tip', name: '海', order: 0 });
    const other = await request('POST', tags, { group: 'tip', name: '山', order: 0 });
    const category = await create('category', series, '地形');
    const tip = await create('tip', category, '白岬', '未公開の本文', { tagIds: JSON.stringify([used.id]) });
    await publish(tip);
    const saved = await get(tip);
    await request('PATCH', '/api/admin/nodes/' + tip, {
      expectedRevision: saved.revision, content: { ...saved.draft, details: { tagIds: '[]' } },
    });
    const page = await open('/masters/tags');
    const row = id => page.locator('tr[data-master="' + id + '"]');
    const add = page.getByRole('button', { name: /新規入力$/ });
    const fresh = page.locator('tr').filter({ has: page.getByLabel('新規名称') });
    await row(other.id).locator('.master-toggle').click();
    assert.equal(await fresh.count(), 0);
    await add.click();
    await fresh.getByLabel('新規タグ用途').selectOption('tip');
    await fresh.getByLabel('新規名称').fill(' 海 ');
    await fresh.getByRole('button', { name: '保存' }).click();
    assert.match(await fresh.getByRole('alert').innerText(), /同名/);
    assert.equal(await fresh.getByLabel('新規名称').inputValue(), ' 海 ');
    const rename = row(other.id).getByLabel('名称', { exact: true });
    await rename.fill('海');
    await row(other.id).getByRole('button', { name: /保存$/ }).click();
    assert.match(await row(other.id).getByRole('alert').innerText(), /同名/);
    await fresh.getByRole('button', { name: 'キャンセル' }).click();
    await page.locator('dialog[open] .dialog-confirm').click();
    await page.locator('dialog[open]').waitFor({ state:'hidden' });
    assert.equal(await fresh.count(), 0);
    assert.equal(await rename.inputValue(), '海');
    await rename.fill('山地');
    await row(other.id).getByRole('button', { name: /保存$/ }).click();
    await row(other.id).getByText('更新しました。').waitFor();
    await row(used.id).getByRole('button', { name: /削除$/ }).click();
    await page.locator('dialog[open] .dialog-confirm').click();
    const blocked = row(used.id).getByRole('alert');
    for (const value of ['海', '白岬', '地形', '公開原稿', '解除']) assert.ok((await blocked.innerText()).includes(value));
    assert.doesNotMatch(await blocked.innerText(), /未公開の本文/);
    await row(used.id).locator('.master-toggle').click();
    await row(used.id).getByLabel('名称', { exact: true }).fill('別名');
    await row(used.id).getByRole('button', { name: /保存$/ }).click();
    await blocked.filter({ hasText: '改名' }).waitFor();
    assert.match(await blocked.innerText(), /白岬/);
  });
});

test('C36 concurrent edit while deleting an unchanged row leaves a visible conflict', async () => {
  await scenario(async ({ open, api, request }) => {
    const tags = api + '/masters/tags';
    const tag = await request('POST', tags, { group:'memo', name:'空', order:0 });
    const page = await open('/masters/tags');
    const row = page.locator('tr[data-master="' + tag.id + '"]');
    await row.getByRole('button', { name:/削除$/ }).click();
    const remote = await request('PATCH', tags + '/' + tag.id, {
      group:'memo', name:'曇天', order:0, expectedRevision:tag.revision,
    });
    await page.locator('dialog[open] .dialog-confirm').click();
    await row.getByRole('alert').filter({ hasText:'再読込' }).waitFor();
    assert.deepEqual(await request('GET', tags), [remote]);
    await page.getByRole('button', { name:'再読込', exact:true }).click();
    await row.getByText('曇天', { exact:true }).waitFor();
    assert.equal(await row.getByRole('alert').count(), 0);
  });
});
