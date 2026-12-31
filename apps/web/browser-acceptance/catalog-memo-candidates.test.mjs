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

test('R4: new and existing words use saved language positions, including gaps, without changing the reference', async () => {
  await scenario(async ({ series, open, create, request }) => {
    const first = await create('language', series, '沿岸語');
    const deleted = await create('language', series, '削除');
    const second = await create('language', series, '沿岸語');
    await request('POST', '/api/admin/nodes/' + deleted + '/soft-delete', { expectedRevision: 1 });
    const target = await create('language', series, '内陸語');
    const source = await create('word', second, 'al', '', { meanings:'[]' });
    const word = await create('word', target, 'sky', '', { meanings:'[]' });
    for (const suffix of ['/create/word/' + target, '/dictionaries/words/' + word + '/edit']) {
      const page = await open(suffix);
      if (suffix.endsWith('/edit')) await page.getByRole('button', { name:'意味を追加' }).first().click();
      await page.getByRole('button', { name:/語源を追加$/ }).first().click();
      const row = page.locator('.word-origin');
      await page.setViewportSize({ width:320, height:844 });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Page.setFontSizes', { fontSizes:{ standard:32 } });
      const language = row.locator('select');
      await language.selectOption(second);
      assert.deepEqual(await language.locator('option').evaluateAll(opts => opts.map(o => [o.value, o.text])), [
        ['', '参照なし'], [first, '沿岸語 (#1)'], [second, '沿岸語 (#3)'], [target, '内陸語'],
      ]);
      await row.locator('textarea').fill('空');
      const input = row.locator('input');
      await input.fill('al');
      await row.getByRole('option', { name:'al' }).click();
      assert.equal(await input.getAttribute('data-selected-id'), source);
      assert.equal(await language.locator(':checked').innerText(), '沿岸語 (#3)');
      await row.locator('.full-selection').getByText('沿岸語 (#3)', {exact:true}).waitFor();
      await language.selectOption(first);
      assert.equal(await input.getAttribute('data-selected-id'), null);
      assert.equal(await row.locator('textarea').inputValue(), '空');
      await row.locator('.full-selection').getByText('沿岸語 (#1)', {exact:true}).waitFor();
      assert.equal((await row.locator('.full-selection').innerText()).trim(), '沿岸語 (#1)');
    }
  });
});

test('R5: etymology fields and clear actions identify their meaning and origin in both locales', async () => {
  await scenario(async ({ series, open, create, author, base }) => {
    const pos = randomUUID();
    const language = await create('language', series, '沿岸語', '', {
      wordClasses: JSON.stringify([{ id:pos, name:'noun', description:'' }]),
    });
    const wordId = await create('word', language, 'al', '', { meanings:'[]' });
    const origin = () => ({ id:randomUUID(), languageId:language, wordId, note:'空' });
    const meanings = ['空', '青空'].map(definition => ({ id:randomUUID(), definition, partOfSpeechId:pos,
      etymologies:[origin(), { ...origin(), note:'天' }] }));
    const target = await create('word', language, 'sky', '', { meanings:JSON.stringify(meanings) });
    for (const locale of ['ja','en']) {
      await author.addCookies([{ name:'eternalia-ui-language', value:locale, url:base }]);
      const page = await open('/dictionaries/words/' + target + '/edit');
      const rows = page.locator('.word-origin');
      await rows.nth(3).waitFor();
      for (let i = 0; i < 4; i++) {
        const m = Math.floor(i / 2) + 1, n = i % 2 + 1, ja = locale === 'ja';
        const context = ja ? '意味 ' + m + ' 語源 ' + n : 'Meaning ' + m + ' Etymology ' + n;
        for (const [role, field] of [
          ['combobox', ja ? '参照する言語' : 'Source language'],
          ['combobox', ja ? '参照する単語' : 'Source word'],
          ['textbox', ja ? '語源の説明' : 'Etymology note'],
          ['button', ja ? '参照する単語を解除' : 'Source word - Clear'],
        ]) assert.equal(await rows.nth(i).getByRole(role, { name:context + ' - ' + field, exact:true }).count(), 1, context + ' ' + field);
      }
      await rows.nth(2).locator('.candidate-field button').click();
      assert.deepEqual(await rows.locator('input').evaluateAll(els => els.map(el => el.dataset.selectedId || null)), [wordId,wordId,null,wordId]);
      assert.equal(await rows.nth(2).locator('textarea').inputValue(), '空');
    }
  });
});

test('R5: simultaneous word input failures identify and retry only the requested lookup', async () => {
  await scenario(async ({ series, open, create }) => {
    const language = await create('language', series, '沿岸語');
    const page = await open('/create/word/' + language);
    const calls = { characters:0, origins:0 };
    await page.route('**/word-input/*', route => {
      const key = route.request().url().split('/').at(-1);
      return ++calls[key] === 1 ? route.fulfill({ status:503 }) : route.continue();
    });
    await page.locator('.create-form [data-field=title]').fill('al');
    await page.getByRole('button', { name:/語源を追加$/ }).first().click();
    await page.locator('.create-form [role=alert] button').nth(1).waitFor();
    for (const [name, key] of [['語源の参照候補を再読込','origins'],['音韻規則を再読込','characters']]) {
      const button = page.getByRole('button', { name, exact:true });
      assert.equal(await button.count(), 1, name);
      await button.click();
      await button.waitFor({ state:'detached' });
      assert.equal(calls[key], 2);
      if (key === 'origins') assert.equal(calls.characters, 1);
    }
    assert.equal(await page.locator('.create-form [data-field=title]').inputValue(), 'al');
  });
});

test('R6: at 320px native fields keep short values legible and expose full long selections without wrapping the row', async () => {
  await scenario(async ({ series, open, create }) => {
    const pos = randomUUID();
    const language = await create('language', series, '沿岸語', '', {
      wordClasses:JSON.stringify([{ id:pos, name:'noun', description:'' }]),
    });
    const names = ['沿岸語', 'アルヴェリア沿岸地域共通語'];
    const spellings = ['al', 'aldae-miliana-saralén'];
    const origins = [];
    for (const [i, name] of names.entries()) {
      const languageId = i ? await create('language', series, name) : language;
      const wordId = await create('word', languageId, spellings[i], '', { meanings:'[]' });
      origins.push({ id:randomUUID(), languageId, wordId, note:'空' });
    }
    const target = await create('word', language, 'sky', '', {
      meanings:JSON.stringify([{ id:randomUUID(), partOfSpeechId:pos, definition:'空', etymologies:origins }]),
    });
    const page = await open('/dictionaries/words/' + target + '/edit', true);
    const cdp = await page.context().newCDPSession(page);
    const rows = page.locator('.origin-fields');
    await rows.nth(1).waitFor();
    for (const standard of [16, 24, 32]) {
      await cdp.send('Page.setFontSizes', { fontSizes:{ standard } });
      const state = await rows.first().evaluate(async row => {
        await document.fonts.ready;
        const controls = [...row.querySelectorAll('select,input,textarea')];
        const bounds = controls.map(control => control.getBoundingClientRect());
        const room = controls.map(control => {
          const css = getComputedStyle(control);
          return control.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
        });
        return { size:getComputedStyle(document.documentElement).fontSize, room,
          fit:document.documentElement.scrollWidth <= innerWidth && controls[1].scrollWidth <= controls[1].clientWidth,
          inline:bounds[0].right <= bounds[1].left && bounds[1].right <= bounds[2].left &&
            Math.max(...bounds.map(r => r.top)) < Math.min(...bounds.map(r => r.bottom)),
          values:[controls[0].selectedOptions[0].text, controls[1].value, controls[2].value] };
      });
      assert.equal(state.size, standard + 'px');
      assert.deepEqual(state.values, ['沿岸語','al','空']);
      // Three 16px ideographs and the native arrow must fit together.
      assert.ok(state.inline && state.fit && state.room[0] >= 64 && state.room[1] >= 44, JSON.stringify(state));
      for (const value of [names[1],spellings[1]]) {
        const text = rows.nth(1).locator('.full-selection').getByText(value, { exact:true });
        await text.waitFor();
        assert.ok(await text.evaluate(el => {
          const row = el.parentElement.getBoundingClientRect();
          const lines = [...el.getClientRects()];
          return lines.length > 0 && lines.every(r => r.width > 0 && r.left >= row.left - 1 && r.right <= row.right + 1
            && r.top >= row.top - 1 && r.bottom <= row.bottom + 1);
        }));
      }
    }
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
