import { adminEditorUrl } from './admin-editor-url.mjs';
/** LG-05 author UI: a word's POS is picked from its language master, not typed. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

test('LG-05: author creation and meaning editor never offer unregistered POS free-text',
  { timeout: 90_000 }, async () => {
    assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback required');
    const browser = await chromium.launch({ headless: true });
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.addCookies([{ name: 'eternalia_author', value: fixture.authorToken,
        url: base, httpOnly: true, sameSite: 'Lax' }]);
      const authorRequest = context.request;
      async function create(kind, parentId, title, details = {}) {
        const response = await authorRequest.post(base + '/api/admin/nodes', {
          headers: { Origin: base },
          data: { kind, parentId, content: { title, body: '', details } },
        });
        assert.equal(response.status(), 201, await response.text());
        return (await response.json()).id;
      }
      const prefix = fixture.prefix + '-pos-master-input';
      const series = await create('series', null, prefix + '-world');
      const emptyLanguage = await create('language', series, prefix + '-empty', {
        characters: '[]', wordClasses: '[]',
      });
      const noun = { id: randomUUID(), name: '名詞', description: '名詞の説明' };
      const registeredLanguage = await create('language', series, prefix + '-registered', {
        characters: '[]', wordClasses: JSON.stringify([noun]),
      });
      const emptyWord = await create('word', emptyLanguage, prefix + '-word', { meanings: '[]' });
      const page = await context.newPage();

      await page.goto(base + '/admin/series/' + series + '/create/word/' + emptyLanguage);
      const emptyCreate = page.getByLabel('新しい意味の品詞');
      await emptyCreate.waitFor();
      assert.equal(await emptyCreate.evaluate(el => el.tagName.toLowerCase()), 'select');
      assert.equal(await emptyCreate.isDisabled(), true,
        'an empty master must not switch the POS field into a text input');
      assert.equal(await page.locator('form.create-form input[data-field="class-name"]').count(), 0);
      await page.getByText('この言語に品詞が登録されていません。', { exact: true }).waitFor();
      assert.equal(await page.getByRole('link', { name: '品詞を管理', exact: true }).getAttribute('href'),
        '/admin/series/' + series + '/dictionaries/languages/' + emptyLanguage + '/edit');

      await page.goto(base + '/admin/series/' + series + '/create/word/' + registeredLanguage);
      const registeredCreate = page.getByLabel('新しい意味の品詞');
      await registeredCreate.waitFor();
      assert.equal(await registeredCreate.isEnabled(), true);
      const choices = await registeredCreate.locator('option').evaluateAll(options => options.map(o => o.value));
      assert.deepEqual(choices, ['', noun.id], 'registered master IDs only');
      assert.equal(await page.locator('form.create-form input[data-field="class-name"]').count(), 0);
      await registeredCreate.selectOption(noun.id);
      assert.equal(await registeredCreate.inputValue(), noun.id);
      await registeredCreate.selectOption(''); // avoid unsaved-input navigation prompt

      await page.goto(await adminEditorUrl(page, base, emptyWord));
      await page.getByRole('heading', { name: '単語：' + prefix + '-word' }).waitFor();
      await page.getByRole('button', { name: '意味を追加' }).first().click();
      const meaningEditor = page.locator('fieldset.word-meanings section.word-meaning');
      await meaningEditor.waitFor();
      const emptyEdit = meaningEditor.locator('select').first();
      await emptyEdit.waitFor();
      assert.equal(await emptyEdit.evaluate(el => el.tagName.toLowerCase()), 'select');
      assert.equal(await emptyEdit.isDisabled(), true);
      assert.equal(await page.locator('.word-meanings input[type="text"]').count(), 0);
      assert.equal(await emptyEdit.locator('option').count(), 1, 'no invented POS option');

      await page.close();
      await context.close();
    } finally {
      await browser.close();
    }
  });


test('LG-05/D09: a draft-only POS can be saved but blocks word publication until the language is updated', {
  timeout: 90_000,
}, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'disposable loopback required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await author.addCookies([{ name: 'eternalia_author', value: fixture.authorToken,
      url: base, httpOnly: true, sameSite: 'Lax' }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-pos-snapshot-' + randomUUID().slice(0, 8);
    const existingClass = { id: randomUUID(), name: '名詞', description: '' };
    const pendingClassId = randomUUID();
    const secretName = '下書き限定品詞-' + randomUUID().slice(0, 8);
    const publicName = '公開済み品詞-' + randomUUID().slice(0, 8);

    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function authorNode(id) {
      const response = await author.request.get(base + '/api/admin/nodes');
      assert.equal(response.status(), 200, await response.text());
      const node = (await response.json()).find(entry => entry.id === id);
      assert.ok(node, 'missing author node: ' + id);
      return node;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base },
        data: { expectedRevision: (await authorNode(id)).revision },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function setDraftMaster(id, classes) {
      const node = await authorNode(id);
      const response = await author.request.patch(base + '/api/admin/nodes/' + id, {
        headers: { Origin: base },
        data: { expectedRevision: node.revision, content: {
          ...node.draft,
          details: { ...node.draft.details, wordClasses: JSON.stringify(classes) },
        } },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function publicMeaning(id) {
      const response = await reader.request.get(base + '/api/public/items/' + id);
      assert.equal(response.status(), 200, await response.text());
      return JSON.parse((await response.json()).content.details.meanings)[0];
    }

    const series = await create('series', null, prefix + '-series');
    const language = await create('language', series, prefix + '-language', {
      characters: '[]', wordClasses: JSON.stringify([existingClass]),
    });
    await publish(series);
    await publish(language);
    await setDraftMaster(language, [existingClass,
      { id: pendingClassId, name: secretName, description: '' }]);

    const wordName = prefix + '-word';
    const word = await create('word', language, wordName, {
      meanings: JSON.stringify([{
        id: randomUUID(), partOfSpeechId: pendingClassId,
        definition: '公開された意味の説明', etymologies: [],
      }]),
    });
    const saved = await authorNode(word);
    assert.equal(saved.published,null);
    const expectPrivate = async () => {
      const response=await reader.request.get(base+'/api/public/items/'+word);
      assert.equal(response.status(),404);
      const body=await response.text();
      for(const secret of [pendingClassId,secretName,'公開された意味の説明'])assert.ok(!body.includes(secret));
      assert.deepEqual(await authorNode(word),saved);
    };
    const control=await create('word',language,prefix+'-other',{meanings:'[]'});
    const batch=await author.newPage();
    await batch.goto(base+'/admin/series/'+series+'/publication');
    await batch.getByLabel('領域').selectOption('dictionaries');
    const check=id=>batch.locator('.publication-row input[type="checkbox"][value="'+id+'"]');
    await check(word).check();
    await check(control).check();
    await batch.locator('.batch-toolbar').getByRole('button',{name:'公開する',exact:true}).click();
    await batch.locator('dialog[open]').getByRole('button',{name:'公開する',exact:true}).click();
    await batch.getByRole('alert').filter({hasText:'単語で使用している品詞が言語の公開版にありません。先に言語の公開版を更新してください。'}).waitFor();
    // The row error can render before later requests and the final readback finish.
    await batch.getByRole('status').filter({hasText:'失敗 1件、結果未確認 0件'}).waitFor();
    assert.equal(await check(word).isChecked(),true);
    assert.equal(await check(control).isChecked(),false);
    assert.equal((await reader.request.get(base+'/api/public/items/'+control)).status(),200);
    await expectPrivate();
    await batch.close();

    const listing = await reader.newPage();
    await listing.goto(base + '/series/' + series + '/dictionaries/' + language);
    const publicFilter = listing.getByLabel('品詞');
    await publicFilter.waitFor();
    assert.equal(await publicFilter.locator('option').allTextContents().then(
      options => options.some(text => text.includes(secretName))), false);

    const editor = await author.newPage();
    await editor.goto(await adminEditorUrl(editor, base, word));
    await editor.getByRole('heading', { name: '単語：' + wordName }).waitFor();
    const selected = editor.locator('fieldset.word-meanings section.word-meaning select').first();
    assert.equal(await selected.inputValue(), pendingClassId,
      'author must retain the stable draft POS reference');
    assert.equal((await selected.locator('option:checked').textContent())?.trim(), secretName);

    const publishInEditor=async()=>{
      await editor.locator('.publication-editor').getByRole('button',{name:'今すぐ公開',exact:true}).click();
      const response=editor.waitForResponse(r=>r.url().endsWith('/api/admin/nodes/'+word+'/publish')&&r.request().method()==='POST');
      await editor.locator('dialog[open]').getByRole('button',{name:'今すぐ公開',exact:true}).click();
      return response;
    };
    const rejection=await publishInEditor();
    assert.equal(rejection.status(),400);
    await editor.getByText('単語で使用している品詞が言語の公開版にありません。先に言語の公開版を更新してください。',{exact:true}).waitFor();
    assert.equal(await selected.inputValue(),pendingClassId);
    await expectPrivate();

    // Change only the language master draft, then explicitly publish it.
    await setDraftMaster(language, [existingClass,
      { id: pendingClassId, name: publicName, description: '' }]);
    await expectPrivate();
    await publish(language);
    await expectPrivate();
    assert.equal((await publishInEditor()).status(),200);

    const revealed = await publicMeaning(word);
    assert.equal(revealed.partOfSpeechId, pendingClassId);
    assert.equal(revealed.partOfSpeech, publicName);
    assert.equal((await authorNode(word)).revision,saved.revision+1);

    const detail=await reader.newPage();
    await detail.goto(base + '/series/' + series + '/dictionaries/' + language + '/words/' + word);
    await detail.locator('.meaning-definition').getByText('公開された意味の説明').waitFor();
    await detail.locator('.meaning-class').getByText(publicName, { exact: true }).waitFor();
    await listing.reload();
    await publicFilter.getByRole('option', { name: publicName }).waitFor({ state: 'attached' });
    assert.equal(await listing.getByText(secretName).count(), 0,
      'the superseded draft-only name must not appear in the reader');

    await editor.close();
    await listing.close();
    await detail.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});
