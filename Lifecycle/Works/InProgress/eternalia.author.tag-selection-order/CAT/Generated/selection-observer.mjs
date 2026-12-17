/** CM-12 / AC-48,58. Real forms, API, disposable PostgreSQL and anonymous reader. */
import assert from 'node:assert/strict';
import { isDeepStrictEqual as same } from 'node:util';
import { randomUUID } from 'node:crypto';
import { openFixture } from '../../../../../../apps/web/tests/generated/reader-contract-driver.mjs';

const ids = tags => tags.map(t => t.id);
const labels = tags => tags.map(t => t.name);

export async function observeSharedTags() {
  const { base, browser, author, anon, request, create, publish, get, tag, ready } = await openFixture();
  const mark = 'selection-' + randomUUID().slice(0, 8);
  const output = {};
  try {
    const series = await create('series', null, mark);
    const other = await create('series', null, mark + '-foreign');
    const foreign = await tag(other, 'other-group');
    const category = await create('category', series, '資料');
    const tags = [];
    for (let i = 1; i <= 33; ++i) tags.push(await tag(series, '分類' + String(i).padStart(2, '0')));
    const initial = tags.slice(0, 29).reverse();
    const tip = await create('tip', category, mark + '-tip', '元の概要', {
      tagIds: JSON.stringify(ids(initial)), relatedTipIds: '[]',
    });
    for (const id of [series, category, tip]) await publish(id);
    const root = '/admin/series/' + series;
    const memoApi = '/api' + root + '/memos';
    const memo = await request('POST', memoApi, {
      title: mark + '-memo', body: '作者専用', tags: ids(initial),
    });
    async function publicTip() {
      const res = await anon.request.get(base + '/api/public/items/' + tip);
      assert.equal(res.status(), 200);
      return res.json();
    }
    const previous = await publicTip();
    const chosen = [...initial, tags[31], tags[29], tags[30]];
    const removed = chosen[10];
    const remaining = chosen.filter(t => t.id !== removed.id);
    const order = [...remaining, removed];

    for (const kind of ['設定', 'メモ']) {
      const isTip = kind === '設定';
      const path = root + (isTip ? '/settings/tips/' + tip + '/edit' : '/memos');
      const editApi = isTip ? '/api/admin/nodes/' + tip : memoApi + '/' + memo.id;
      const read = async () => isTip ? (await get(tip)).draft : request('GET', editApi);
      const before = await read();
      const changedTitle = mark + '-' + kind, changedBody = '未保存 ' + kind;
      const page = await author.newPage();
      page.setDefaultTimeout(10000);
      await page.setViewportSize({ width: 390, height: 844 });
      const form = page.locator(isTip ? '.studio-editor form' : '.memo-editor');
      const title = form.locator('input[maxlength="150"]');
      const body = form.locator(isTip ? 'textarea[maxlength="100000"]' : 'textarea');
      const picker = form.locator('.tag-picker');
      const select = picker.locator('select');
      const values = () => select.locator('option').evaluateAll(nodes => nodes.map(n => n.value).filter(Boolean));
      const selected = () => picker.locator('.tag-list li span').allTextContents();
      const add = picker.getByRole('button', {name:'タグを追加',exact:true});
      const record = (field, value) => { output['出力.' + kind + field] = value; };
      async function openEditor() {
        await page.goto(base + path);
        await ready(page);
        if (!isTip) await page.locator('.memo-list button').filter({hasText:mark}).click();
        await select.locator('option[value="' + tags[32].id + '"]').waitFor({state:'attached'});
      }
      try {
        await openEditor();
        assert.deepEqual(await selected(), labels(initial), 'fixture must begin with 29 ordered tags');
        const writes = [];
        page.on('request', r => {
          if (r.method() !== 'GET' && new URL(r.url()).pathname === editApi) writes.push(r.method());
        });
        await title.fill(changedTitle);
        await body.fill(changedBody);
        const available = await values();
        let isolated = !available.includes(foreign.id) && initial.every(t => !available.includes(t.id));
        const sizes = [];
        for (const item of chosen.slice(initial.length)) {
          await select.selectOption(item.id);
          if (await add.isDisabled()) break;
          await add.click();
          sizes.push((await selected()).length);
          isolated &&= !(await values()).includes(item.id);
        }
        const afterAdd = await selected();
        record('追加', same(afterAdd, labels(chosen)));
        record('候補分離', isolated);
        await picker.getByRole('button', {name:removed.name+'を削除',exact:true}).click();
        record('残順', same(await selected(), labels(remaining)));
        await select.selectOption(removed.id);
        if (await add.isEnabled()) await add.click();
        record('再追加', same(await selected(), labels(order)));
        record('入力保持', await title.inputValue() === changedTitle && await body.inputValue() === changedBody &&
          writes.length === 0 && same(await read(), before));
        const mutation = page.waitForResponse(r => new URL(r.url()).pathname === editApi && r.request().method() === 'PATCH');
        await form.getByRole('button', {name:isTip ? '下書きを保存' : '保存', exact:true}).click();
        const response = await mutation;
        const saved = await read();
        const stored = isTip ? JSON.parse(saved.details.tagIds) : saved.tags;
        record('保存順', response.ok() && same(stored, ids(order)) && saved.title === changedTitle && saved.body === changedBody);
        console.log('CM-12', kind, JSON.stringify({ sizes, added: afterAdd.length, save: response.status(), stored: stored.length }));
        // A fresh document forces the form to consume persisted data.
        await openEditor();
        record('再表示', same(await selected(), labels(order)) && await title.inputValue() === changedTitle);
      } finally {
        await page.close();
      }
    }
    output['出力.未公開保護'] = same(await publicTip(), previous);
    await publish(tip);
    const publicDetails = (await publicTip()).content.details;
    output['出力.公開名順'] = same(JSON.parse(publicDetails.tags), labels(order)) && !('tagIds' in publicDetails);
    const denied = await anon.request.get(base + memoApi + '/' + memo.id);
    output['出力.メモ非公開'] = denied.status() === 401;
    return output;
  } finally {
    await browser.close();
  }
}
