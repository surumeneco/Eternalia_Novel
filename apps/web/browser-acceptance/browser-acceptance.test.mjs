import { openCandidates, chooseCandidate, candidateIds } from './candidate-search.mjs';
import { adminEditorUrl } from './admin-editor-url.mjs';
/**
 * Browser acceptance against the real built Nuxt/Nest/PostgreSQL application.
 * A synthetic author session is seeded only in an empty disposable CI database.
 * This is not an end-to-end test of Discord's OAuth2 identity provider.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { selectSiblings, orderTitles, orderApply } from './inline-order.mjs';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;
// Publication remains editable on each author editor; the separate management
// grid is reserved for bulk work and is tested independently.
async function respondToAppDialog(page, accepted) {
  const dialog = page.locator('dialog.eternalia-dialog[open]');
  await dialog.waitFor({ timeout: 8000 });
  const button = accepted ? dialog.locator('button.dialog-confirm') : dialog.getByRole('button',{name:'キャンセル',exact:true});
  assert.ok((await button.innerText()).trim());
  await button.click();
}
async function publicationArea(page) {
  if(!new URL(page.url()).searchParams.has('section'))return page.locator('.publication-editor');
  const fieldset=page.locator('.tip-section-list .section-draft');
  await fieldset.waitFor();
  const date=fieldset.locator('button:has(.bi-calendar-plus)');
  if(await date.getAttribute('aria-expanded')!=='true')await date.click();
  return fieldset;
}
async function publishFromEditor(editor, returnToGrid) {
  const section = await publicationArea(editor);
  const privateApply = section.getByRole('button', { name: '非公開のまま原稿を反映', exact: true });
  const action = await privateApply.count() ? privateApply : section.getByRole('button', { name: '今すぐ公開' });
  const label = await action.innerText();
  await action.click();
  const dialog = editor.locator('dialog.eternalia-dialog[open]');
  await dialog.getByRole('button', { name: label, exact: true }).click();
  if (returnToGrid) {
    await editor.waitForURL(url => url.pathname === returnToGrid);
    await editor.locator('.admin-node-grid').waitFor();
    return;
  }
  if(label==='今すぐ公開')return editor.getByText(/^(公開しました。|公開内容を更新しました。)$/).waitFor();
  const result = { '公開する': '公開しました。', '公開に反映する': '公開内容を更新しました。', '非公開のまま原稿を反映': '非公開のまま反映しました。' };
  await editor.getByText(result[label], { exact: true }).waitFor();
}
async function setEditorVisibility(editor, visible) {
  const section = await publicationArea(editor);
  const label=visible?'今すぐ公開':'非公開にする';
  await section.getByRole('button',{name:label}).click();
  await editor.locator('dialog.eternalia-dialog[open]').getByRole('button',{name:label,exact:true}).click();
  await editor.getByText(visible?'公開しました。':'非公開にしました。',{exact:true}).waitFor();
}
async function setEditorSchedule(editor, date) {
  const section = editor.locator('.publication-editor');
  await section.locator('input[type="datetime-local"]').fill(date);
  await section.getByRole('button', { name: '日時を設定' }).click();
  await editor.getByText('公開開始日時を更新しました。').waitFor();
}


test('anonymous mobile reading and browser-based author draft/publish workflow', { timeout: 120_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const reader = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const readerPage = await reader.newPage();
    const storyResponse = await readerPage.goto(base + '/series/' + fixture.seriesA + '/stories');
    const storyText = await readerPage.locator('body').innerText();
    assert.equal(storyResponse?.status(), 200, 'story HTTP response: ' + storyText.slice(0, 1500));
    assert.ok(storyText.includes(fixture.prefix + '-world-A') &&
      storyText.includes(fixture.prefix + '-book-A'),
      'story home must list its volumes under the published series; got: ' + storyText.slice(0, 2000));
    for (const selector of ['.site-header', '.site-aside', '.site-main', '.site-footer', '.topic-path']) {
      assert.equal(await readerPage.locator(selector).count(), 1,
        'legacy reader shell must preserve ' + selector + ' on the story page');
    }
    const overflow = await readerPage.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
    }));
    assert.ok(overflow.content <= overflow.viewport + 2,
      'story page must not require horizontal scrolling on mobile: ' + JSON.stringify(overflow));

    await readerPage.goto(base + '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter);
    await readerPage.locator('.reading-pages[data-position="top"]').getByRole('button', { name: '次のページ' }).waitFor();
    assert.ok((await readerPage.locator('.rich-body').innerText())
      .includes(fixture.prefix + '-published-body'));
    await readerPage.locator('.reading-pages[data-position="top"]').getByRole('button', { name: '次のページ' }).click();
    assert.equal((await readerPage.locator('.reading-pages[data-position="top"] .reading-page-position').innerText()).trim(), '2 / 2');
    assert.ok(!(await readerPage.locator('body').innerText())
      .includes(fixture.prefix + '-unpublished-draft-body'));

    // Each series-owned resource has a dedicated canonical route. The domain
    // homepage lists its immediate children; deeply nested filters live below.
    for (const [area, title] of [
      ['stories', 'ストーリー'], ['settings', '設定集'],
      ['dictionaries', '辞書'], ['timeline', '年表'],
    ]) {
      await readerPage.goto(base + '/series/' + fixture.seriesA + '/' + area);
      await readerPage.locator('.site-main').getByRole('heading', { name: title, exact: true }).waitFor();
      if (area === 'timeline') {
        const periodChoice = readerPage.locator('.period-filter').getByRole('checkbox', {
          name: fixture.prefix + '-visible-period', exact: true,
        });
        await periodChoice.waitFor();
        assert.equal(await periodChoice.isChecked(), true, 'published period is selected by default');
      }
      const content = await readerPage.locator('body').innerText();
      assert.ok(content.includes(fixture.prefix + '-world-A'), 'missing series at ' + area);
    }

    // AC-65: all four public domain pages must remain within the document
    // viewport on representative phone, tablet and desktop widths.
    const screenshotDir = process.env.HTTP_SCREENSHOT_DIR;
    if (screenshotDir) await mkdir(screenshotDir, { recursive: true });
    for (const width of [320, 390, 768, 1280]) {
      await readerPage.setViewportSize({ width, height: 844 });
      for (const domain of ['stories', 'settings', 'dictionaries', 'timeline']) {
        await readerPage.goto(base + '/series/' + fixture.seriesA + '/' + domain);
        const dimensions = await readerPage.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        assert.ok(dimensions.content <= dimensions.viewport + 2,
          domain + ' horizontal overflow at ' + width + 'px: ' + JSON.stringify(dimensions));
        if (screenshotDir && (width === 320 || width === 390 || width === 1280)) {
          await readerPage.screenshot({ path: join(screenshotDir, domain + '-' + width + '.png'), fullPage: true });
        }
      }
    }
    await readerPage.setViewportSize({ width: 390, height: 844 });

    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const studio = await author.newPage();
    await studio.goto(base + '/admin/series');
    await studio.getByRole('link', { name: '新規シリーズ' }).click();
    await studio.locator('form.create-form').waitFor();
    const title = fixture.prefix + '-browser-created';
    await studio.locator('.create-form input').fill(title);
    await studio.getByRole('button', { name: '作成', exact: true }).click();
    await studio.getByRole('heading', { name: title+'を編集' }).waitFor();
    if (screenshotDir) await studio.screenshot({ path: join(screenshotDir, 'studio-desktop.png'), fullPage: true });

    const textarea = studio.locator('.studio-editor textarea');
    await textarea.fill('ブラウザから保存した公開用の説明');
    await studio.getByRole('button', { name: '下書きを保存' }).click();
    await studio.getByText('下書きを保存しました。').waitFor();

    const nodesResponse = await author.request.get(base + '/api/admin/nodes');
    assert.equal(nodesResponse.status(), 200);
    const nodes = await nodesResponse.json();
    const created = nodes.find(node => node.kind === 'series' && node.draft.title === title);
    assert.ok(created?.id, 'browser-created series should persist in PostgreSQL');
    assert.equal((await reader.request.get(base + '/api/public/items/' + created.id)).status(), 404,
      'draft must not become public without explicit publication');

    await publishFromEditor(studio, '/admin/series');
    await studio.locator('.admin-node-grid a[href="/admin/series/' + created.id + '/edit"]').click();
    await studio.getByRole('heading', { name: title+'を編集' }).waitFor();
    await readerPage.goto(base + '/series/' + created.id);
    await readerPage.getByRole('heading', { name: title }).waitFor();
    assert.ok((await readerPage.locator('body').innerText()).includes('ブラウザから保存した公開用の説明'));

    // Publishing and visibility changes must not overwrite the unsaved editor
    // buffer or accidentally publish it. Verify the direct anonymous endpoint.
    const unsavedBeforePublication = '公開操作をしても残す未保存の文章';
    await textarea.fill(unsavedBeforePublication);
    await publishFromEditor(studio);
    assert.equal(await textarea.inputValue(), unsavedBeforePublication,
      'publication must preserve the unsaved author buffer');
    const unchangedPublic = await reader.request.get(base + '/api/public/items/' + created.id);
    assert.equal(unchangedPublic.status(), 200);
    assert.equal((await unchangedPublic.json()).content.body, 'ブラウザから保存した公開用の説明',
      'unsaved author text must not enter the public snapshot');

    await setEditorVisibility(studio, false);
    assert.equal(await textarea.inputValue(), unsavedBeforePublication,
      'hiding an item must preserve the unsaved author buffer');
    assert.equal((await reader.request.get(base + '/api/public/items/' + created.id)).status(), 404,
      'anonymous direct API access must be blocked after hiding');
    await readerPage.goto(base + '/series/' + created.id);
    assert.ok(!(await readerPage.locator('body').innerText()).includes(title),
      'hidden series title must not appear in anonymous direct browser navigation');

    await setEditorVisibility(studio, true);
    assert.equal(await textarea.inputValue(), unsavedBeforePublication,
      'restoring visibility must preserve the unsaved author buffer');
    const restoredPublic = await reader.request.get(base + '/api/public/items/' + created.id);
    assert.equal(restoredPublic.status(), 200);
    assert.equal((await restoredPublic.json()).content.body, 'ブラウザから保存した公開用の説明',
      'restoring visibility must not publish an unsaved draft');

    // PB-05: a future start time hides the published snapshot even when the
    // public flag remains enabled; clearing the date restores it unchanged.
    await setEditorSchedule(studio, '2100-01-01T00:00');
    assert.equal((await reader.request.get(base + '/api/public/items/' + created.id)).status(), 404,
      'future publication date must hide the direct anonymous endpoint');
    // A series's own date belongs to its individual editor. The scoped
    // publication grid edits descendants, not the series itself.
    await setEditorSchedule(studio, '');
    const childTitle=title+'-scheduled-arc';
    const createChild=await author.request.post(base+'/api/admin/nodes',{
      headers:{Origin:base},data:{kind:'volume',parentId:created.id,content:{title:childTitle,body:childTitle,details:{}}}});
    assert.equal(createChild.status(),201,await createChild.text());
    const childId=(await createChild.json()).id;
    async function changeChild(operation,fields={}) {
      const readback=await author.request.get(base+'/api/admin/nodes');
      assert.equal(readback.status(),200);
      const child=(await readback.json()).find(n=>n.id===childId);
      assert.ok(child);
      const response=await author.request.post(base+'/api/admin/nodes/'+childId+'/'+operation,{
        headers:{Origin:base},data:{expectedRevision:child.revision,...fields}});
      assert.equal(response.status(),200,await response.text());
    }
    await changeChild('publish');
    await changeChild('visibility',{isPublic:true,publicSince:Date.parse('2099-12-31T15:00:00Z')});
    assert.equal((await reader.request.get(base+'/api/public/items/'+childId)).status(),404);
    const publicationManagement = await author.newPage();
    await publicationManagement.goto(base + '/admin/series/' + created.id + '/publication');
    const visibilityFilter = publicationManagement.getByRole('combobox',{name:'閲覧可否'});
    const managedRow = publicationManagement.locator('.publication-row').filter({
      has: publicationManagement.getByRole('heading', { name: childTitle, exact: true }),
    });
    await managedRow.waitFor();
    await visibilityFilter.selectOption('visible');
    assert.equal(await managedRow.count(), 0,
      'future-scheduled arc must not appear in the visible filter');
    await visibilityFilter.selectOption('hidden');
    await managedRow.waitFor();
    assert.equal(await publicationManagement.getByRole('heading', { name: fixture.prefix + '-world-A', exact: true }).count(), 0,
      'another series must never appear in the selected series publication list');
    await visibilityFilter.selectOption('all');
    await managedRow.locator('.publication-date summary').click();
    await managedRow.locator('input[type="datetime-local"]').fill('');
    await managedRow.getByRole('button', { name: '日時を保存' }).click();
    await publicationManagement.getByText('公開開始日時を更新しました。').waitFor();

    // AC-14: a successful mutation followed by a failed readback is not a
    // verified success. Do not silently acknowledge a stale management view.
    await managedRow.locator('input[type="datetime-local"]').fill('2100-01-01T00:00');
    await publicationManagement.route('**/api/admin/series/'+created.id+'/publication', async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"test readback failure"}' });
      } else {
        await route.continue();
      }
    });
    await managedRow.getByRole('button', { name: '日時を保存' }).click();
    await publicationManagement.getByText('更新の送信後に最新の状態を取得できませんでした。再読込して内容を確認してください。',{exact:true}).waitFor();
    assert.equal(await publicationManagement.getByText('公開開始日時を更新しました。').count(), 0,
      'a failed post-write readback must not be reported as verified success');
    await publicationManagement.unroute('**/api/admin/series/'+created.id+'/publication');
    await publicationManagement.getByRole('button', { name: '再読込' }).click();
    await managedRow.locator('input[type="datetime-local"]').fill('');
    await managedRow.getByRole('button', { name: '日時を保存' }).click();
    await publicationManagement.getByText('公開開始日時を更新しました。').waitFor();
    const childAfterClear=await reader.request.get(base+'/api/public/items/'+childId);
    assert.equal(childAfterClear.status(),200,'clearing a descendant schedule restores public access');
    assert.equal((await childAfterClear.json()).content.body,childTitle);
    await publicationManagement.close();
    const afterScheduleClear = await reader.request.get(base + '/api/public/items/' + created.id);
    assert.equal(afterScheduleClear.status(), 200, 'clearing a schedule restores public access');
    assert.equal((await afterScheduleClear.json()).content.body, 'ブラウザから保存した公開用の説明');
    assert.equal(await textarea.inputValue(), unsavedBeforePublication,
      'publication date changes must preserve the unsaved author buffer');

    // Cancelling the native discard warning must preserve unsaved text.
    await textarea.fill('下書き未保存の編集内容');
    await studio.locator('main nav.topic-path a[href="/admin/series"]').click();
    await respondToAppDialog(studio, false);
    assert.equal(await textarea.inputValue(), '下書き未保存の編集内容');
    await studio.locator('main nav.topic-path a[href="/admin"]').click();
    await respondToAppDialog(studio, false);
    assert.equal(new URL(studio.url()).pathname, '/admin/series/' + created.id + '/edit',
      'cancelled nested-route navigation must retain the editor');
    assert.equal(await textarea.inputValue(), '下書き未保存の編集内容');

    await studio.locator('main nav.topic-path a[href="/admin"]').click();
    await respondToAppDialog(studio, true);
    await studio.getByRole('heading', { name: '管理ホーム', exact: true }).waitFor();

    // The chapter editor must preserve the selected text and place the caret
    // inside the reading field when inserting ruby markup.
    const manuscript = await author.newPage();
    await manuscript.goto(await adminEditorUrl(manuscript, base, fixture.chapter));
    const chapterBody = manuscript.locator('.studio-editor textarea');
    await chapterBody.waitFor();
    await chapterBody.fill('漢字');
    await chapterBody.evaluate(element => {
      element.focus();
      element.setSelectionRange(0, 2);
    });
    await manuscript.getByRole('button', { name: '選択文字にルビを付ける' }).click();
    assert.equal(await chapterBody.inputValue(), '｜漢字《よみ》');
    const readingSelection = await chapterBody.evaluate(element =>
      element.value.slice(element.selectionStart, element.selectionEnd));
    assert.equal(readingSelection, 'よみ');

    // AC-65: native keyboard Undo must remove only the toolbar insertion,
    // not the manuscript typed before it. A direct textarea value assignment
    // is not part of Chromium's native undo stack.
    await chapterBody.fill('');
    await chapterBody.pressSequentially('東京');
    await chapterBody.evaluate(element => {
      element.focus();
      element.setSelectionRange(0, 2);
    });
    await manuscript.getByRole('button', { name: '選択文字にルビを付ける' }).click();
    assert.equal(await chapterBody.inputValue(), '｜東京《よみ》');
    await chapterBody.press('Control+z');
    assert.equal(await chapterBody.inputValue(), '東京',
      'Undo must revert only the ruby toolbar insertion');

    // AC-03/33/57: pages are real ordered data rather than markers edited
    // inside a single textarea. Insertion and reordering preserve contents.
    await chapterBody.fill('甲乙');
    await manuscript.getByRole('button', { name: 'ページを追加',exact:true }).click();
    await manuscript.getByRole('button', { name: 'このページの後に追加' }).click();
    assert.equal(await chapterBody.inputValue(), '', 'new page is initially empty');
    await chapterBody.fill('第二頁');
    await manuscript.getByRole('button', { name: '前へ移動' }).click();
    assert.equal(await chapterBody.inputValue(), '第二頁');
    await manuscript.getByRole('button', { name: '次のページ' }).click();
    assert.equal(await chapterBody.inputValue(), '甲乙', 'reordering must preserve the other page');

    await chapterBody.dispatchEvent('compositionstart');
    assert.equal(await manuscript.getByRole('button', { name: '選択文字にルビを付ける' }).isDisabled(), true,
      'toolbar must not modify a composing IME buffer');
    await chapterBody.dispatchEvent('compositionend');
    assert.equal(await manuscript.getByRole('button', { name: '選択文字にルビを付ける' }).isEnabled(), true);

    // Direct child routes of the author workspace must render their own pages.
    const adminViews = await author.newPage();
    for (const [path, heading] of [
      [('/admin/series/'+fixture.seriesA+'/memos'), 'メモ'],
      ['/admin/series/' + fixture.seriesA + '/stories/volumes', '編'],
      ['/admin/series/' + fixture.seriesA + '/publication', '公開管理'],
    ]) {
      await adminViews.goto(base + path);
      await adminViews.getByRole('heading', { name: heading, exact: true }).waitFor();
    }
    // PB-18: use independent targets, not the shared fixture whose original
    // published snapshot is needed by later anonymous search/HTTP tests.
    await manuscript.close();
    const visibilityPage = await author.newPage();
    async function createVisibilityTarget(kind, parentId, details = {}) {
      const title = fixture.prefix + '-reopen-' + kind;
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base }, data: { kind, parentId, content: { title, body: '旧公開本文', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      const id = (await response.json()).id;
      const publish = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(publish.status(), 200, await publish.text());
      return id;
    }
    const testSeries = await createVisibilityTarget('series', null);
    const testVolume = await createVisibilityTarget('volume', testSeries);
    const testPart = await createVisibilityTarget('part', testVolume);
    const testCategory = await createVisibilityTarget('category', testSeries);
    const testTip = await createVisibilityTarget('tip', testCategory);
    const testLanguage = await createVisibilityTarget('language', testSeries);
    const testPeriod = await createVisibilityTarget('periodization', testSeries);
    for (const [kind, id, directPath] of [
      ['chapter', await createVisibilityTarget('chapter', testPart), '/series/' + testSeries + '/stories/' + testVolume + '/parts/' + testPart + '/chapters/'],
      ['tipSection', await createVisibilityTarget('tipSection', testTip), '/series/' + testSeries + '/settings/' + testCategory + '/' + testTip + '/sections/'],
      ['word', await createVisibilityTarget('word', testLanguage), '/series/' + testSeries + '/dictionaries/' + testLanguage + '/words/'],
      ['event', await createVisibilityTarget('event', testPeriod, { year: '12' }), '/series/' + testSeries + '/timeline/periods/' + testPeriod + '/events/'],
    ]) {
      const beforeResponse = await reader.request.get(base + '/api/public/items/' + id);
      assert.equal(beforeResponse.status(), 200, kind + ' initially public');
      const before = await beforeResponse.json();
      const saved = (await (await author.request.get(base + '/api/admin/nodes')).json()).find(node => node.id === id);
      assert.ok(saved);
      const newBody = '再公開する保存済み本文-' + kind;
      const content = kind === 'word' ? { ...saved.draft, title: saved.draft.title + '-改訂' }
        : {title: saved.draft.title, body: newBody, details: saved.draft.details};
      const edited = await author.request.patch(base + '/api/admin/nodes/' + id, {
        headers: { Origin: base }, data: { expectedRevision: saved.revision,
          content },
      });
      assert.equal(edited.status(), 200, await edited.text());
      assert.deepEqual((await (await reader.request.get(base + '/api/public/items/' + id)).json()).content, before.content,
        kind + ' saved draft must not change the published snapshot');
      await visibilityPage.goto(await adminEditorUrl(visibilityPage, base, id));
      await setEditorVisibility(visibilityPage, false);
      assert.equal((await reader.request.get(base + '/api/public/items/' + id)).status(), 404,
        kind + ' must be inaccessible to anonymous readers while private');
      await readerPage.goto(base + directPath + id);
      assert.ok(!(await readerPage.locator('body').innerText()).includes(before.content.title),
        kind + ' private title must not leak in the direct reader view');
      await setEditorVisibility(visibilityPage, true);
      const reopenedResponse = await reader.request.get(base + '/api/public/items/' + id);
      assert.equal(reopenedResponse.status(), 200, kind + ' should reopen');
      const reopened = await reopenedResponse.json();
      if (kind === 'word') assert.equal(Object.hasOwn(reopened.content, 'body'), false);
      else assert.equal(reopened.content.body, newBody, kind + ' re-publication must capture the current saved draft');
      assert.equal(reopened.content.title, content.title);
      assert.deepEqual(reopened.content.details, before.content.details);
    }
    await visibilityPage.close();
    await author.close();
    await reader.close();
  } finally {
    await browser.close();
  }
});

test('author browser drafts, publishes and hides chapter, setting, word, grammar and event', { timeout: 240_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const page = await author.newPage();
    const prefix = fixture.prefix + '-four-domain-browser';

    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function publish(id, revision = 1) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: revision },
      });
      assert.equal(response.status(), 200, 'publish ancestor: ' + await response.text());
    }
    async function publicItem(id) {
      const response = await anonymous.request.get(base + '/api/public/items/' + id);
      return { status: response.status(), value: response.status() === 200 ? await response.json() : null };
    }

    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const chapter = await create('chapter', part, 'chapter');
    const category = await create('category', series, 'category', { presets: '[]' });
    const tip = await create('tip', category, 'tip');
    const section = await create('tipSection', tip, 'section');
    const nounId = randomUUID();
    const language = await create('language', series, 'language', { characters: '[]', wordClasses: JSON.stringify([{id:nounId,name:'名詞',description:''}]) });
    const word = await create('word', language, 'word', { meanings: '[]' });
    const authorNodesResponse = await author.request.get(base + '/api/admin/nodes');
    assert.equal(authorNodesResponse.status(), 200);
    const newWord = (await authorNodesResponse.json()).find(node => node.id === word);
    assert.equal(newWord?.isPublic, true, 'new words must default to public visibility');
    const grammar = await create('grammar', language, 'grammar');
    const period = await create('periodization', series, 'period');
    const event = await create('event', period, 'event', { year: '1' });
    for (const id of [series, volume, part, category, tip, language, period]) await publish(id);

    for (const [kind, id] of [
      ['chapter', chapter], ['tipSection', section], ['word', word], ['grammar', grammar], ['event', event],
    ]) {
      await page.goto(await adminEditorUrl(page, base, id));
      if (kind === 'word') {
        await page.getByRole('button', { name: '意味を追加' }).first().click();
        await page.locator('.word-meaning select').first().selectOption(nounId);
      }
      const editor = page.getByRole('textbox', { name: kind==='word'?'意味・説明':kind==='grammar'?'解説':kind==='event'?'概要':kind==='tipSection'?'項目本文':'本文', exact: true });
      const publishedText = result => kind === 'word'
        ? JSON.parse(result.value.content.details.meanings)[0].definition : result.value.content.body;
      await editor.waitFor();
      assert.equal(await editor.count(), 1, kind + ' must expose one labeled text field');
      const first = kind === 'word' ? '第一の意味' : prefix + '-' + kind + '-first-publication';
      const second = prefix + '-' + kind + '-second-publication';
      await editor.fill(first);
      if (kind === 'word') {
        assert.equal(await page.getByRole('textbox', {name:'本文',exact:true}).count(), 0);
        await page.getByRole('button', { name: '語源を追加' }).first().click();
        await page.locator('.word-origin textarea').first().fill('語源は意味単位で保存');
      }
      await page.getByRole('button', { name: kind==='tipSection'?'この項目を保存':'下書きを保存',exact:true }).click();
      await page.getByText(kind==='tipSection'?'項目を保存しました。':'下書きを保存しました。',{exact:true}).waitFor();
      assert.equal((await publicItem(id)).status, 404, kind + ' saved draft must remain private');
      await page.reload();
      await editor.waitFor();
      assert.equal(await editor.inputValue(), first, kind + ' saved draft must survive editor reload');
      if (kind === 'word') {
        assert.equal(await page.locator('.word-meaning textarea').first().inputValue(), '第一の意味',
          'word meaning must survive editor reload');
        assert.equal(await page.locator('.word-origin textarea').first().inputValue(), '語源は意味単位で保存',
          'meaning-scoped etymology must survive editor reload');
      }
      assert.equal((await publicItem(id)).status, 404, kind + ' reload must not publish the draft');

      await publishFromEditor(page);
      const firstPublic = await publicItem(id);
      assert.equal(publishedText(firstPublic), first, kind + ' first publication');
      if (kind === 'word') {
        const meanings = JSON.parse(firstPublic.value.content.details.meanings);
        assert.equal(meanings.length, 1);
        assert.equal(meanings[0].definition, '第一の意味');
        assert.equal(meanings[0].etymologies.length, 1);
        assert.equal(meanings[0].etymologies[0].note, '語源は意味単位で保存');
        assert.match(meanings[0].id, /^[0-9a-f-]{36}$/i);
        assert.match(meanings[0].etymologies[0].id, /^[0-9a-f-]{36}$/i);
      }

      await editor.fill(second);
      await page.getByRole('button', { name: kind==='tipSection'?'この項目を保存':'下書きを保存',exact:true }).click();
      await page.getByText(kind==='tipSection'?'項目を保存しました。':'下書きを保存しました。',{exact:true}).waitFor();
      assert.equal(publishedText(await publicItem(id)), first,
        kind + ' second draft must not change public snapshot');
      await page.reload();
      await editor.waitFor();
      assert.equal(await editor.inputValue(), second, kind + ' second draft must survive editor reload');
      assert.equal(publishedText(await publicItem(id)), first,
        kind + ' reloading an unpublished revision must preserve the public snapshot');

      await publishFromEditor(page);
      assert.equal(publishedText(await publicItem(id)), second, kind + ' explicit republish');

      await setEditorVisibility(page, false);
      assert.equal((await publicItem(id)).status, 404, kind + ' hidden item must not be anonymously accessible');
      await page.reload();
      await editor.waitFor();
      assert.equal((await publicItem(id)).status, 404, kind + ' hidden state must survive reload');
      await setEditorVisibility(page, true);
      assert.equal(publishedText(await publicItem(id)), second,
        kind + ' restoring visibility must retain the last published snapshot');
    }
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('long multilingual manuscript survives browser reload and explicit publication without text loss', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const response = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: {
        kind: 'chapter', parentId: fixture.part,
        content: { title: fixture.prefix + '-unicode-chapter', body: '', details: {} },
      },
    });
    assert.equal(response.status(), 201, await response.text());
    const chapter = (await response.json()).id;
    const manuscript = ('日本語と漢字・ひらがな・カタカナ。Élève、Straße、𠮷、📚。\n' +
      'ルビ｜言葉《ことば》とページ区切り。\n').repeat(250);
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, chapter));
    const editor = page.getByRole('textbox', { name: '本文', exact: true });
    await editor.waitFor();
    await editor.fill(manuscript);
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await page.reload();
    await editor.waitFor();
    assert.equal(await editor.inputValue(), manuscript, 'long multilingual draft must round-trip exactly');
    await publishFromEditor(page);
    const published = await author.request.get(base + '/api/public/items/' + chapter);
    assert.equal(published.status(), 200);
    assert.equal((await published.json()).content.body, manuscript,
      'public snapshot must preserve Unicode, newlines and long manuscript content');
    await author.close();
  } finally {
    await browser.close();
  }
});

test('author memo browser persists tags and acknowledges committed saves independently of collection readback', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const memoTags = [];
    for (const name of ['人物', '調査']) {
      const response = await author.request.post(base + '/api/admin/series/'+fixture.seriesA+'/masters/tags', {
        headers:{ Origin:base }, data:{group:'memo',name,order:memoTags.length},
      });
      assert.equal(response.status(),201,await response.text());
      memoTags.push(await response.json());
    }
    const page = await author.newPage();
    await page.goto(base + ('/admin/series/'+fixture.seriesA+'/memos'));
    await page.getByRole('button', { name: '新規メモ' }).click();
    const title = fixture.prefix + '-browser-memo';
    await page.locator('.memo-editor input').first().fill(title);
    const editor = page.locator('.memo-editor textarea');
    await editor.fill('メモ本文の初稿');
    for (const tag of memoTags) {
      await chooseCandidate(page.locator('.memo-tag-selector'),tag.id);
    }
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await page.getByText('メモを保存しました。').waitFor();

    const listResponse = await author.request.get(base + ('/api/admin/series/'+fixture.seriesA+'/memos'));
    assert.equal(listResponse.status(), 200);
    const created = (await listResponse.json()).find(memo => memo.title === title);
    assert.ok(created?.id, 'memo must persist to PostgreSQL');
    assert.deepEqual(created.tags, memoTags.map(item => item.id));
    await page.locator('.memo-sidebar input[type="search"]').fill('調査');
    await page.locator('.memo-list').getByRole('button', { name: new RegExp(title) }).waitFor();

    await editor.fill('未保存のメモ変更');
    await page.getByLabel('パンくずリスト').getByRole('link', { name: '管理ホーム' }).click();
    await respondToAppDialog(page, false);
    assert.equal(new URL(page.url()).pathname, ('/admin/series/'+fixture.seriesA+'/memos'));
    assert.equal(await editor.inputValue(), '未保存のメモ変更');

    await page.route(('**/api/admin/series/'+fixture.seriesA+'/memos'), async route => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"test readback failure"}' });
      } else {
        await route.continue();
      }
    });
    await page.getByRole('button', { name: '保存', exact: true }).click();
    // The mutation response itself contains the committed memo and revision.
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    assert.equal(await editor.inputValue(),'未保存のメモ変更');
    assert.equal(await page.locator('.memo-list').getByRole('button',{name:new RegExp(title)}).count(),1);
    const confirmedResponse=await author.request.get(base+('/api/admin/series/'+fixture.seriesA+'/memos'));
    assert.equal(confirmedResponse.status(),200);
    const confirmed=(await confirmedResponse.json()).find(memo=>memo.id===created.id);
    assert.equal(confirmed.body,'未保存のメモ変更');
    assert.equal(confirmed.revision,created.revision+1);
    await page.locator('.memo-editor > .heading-actions').getByRole('button',{name:'メモを再読込',exact:true}).click();
    await page.getByText('最新のメモ一覧を取得できませんでした。表示は前回取得時の内容です。',{exact:true}).waitFor();
    assert.equal(await editor.inputValue(),'未保存のメモ変更','failed explicit readback must not discard the acknowledged edit');
    assert.equal(await page.locator('dialog[open]').count(),0,'acknowledged edits are not dirty');

    await page.unroute(('**/api/admin/series/'+fixture.seriesA+'/memos'));
    await page.locator('.memo-editor > .heading-actions').getByRole('button', { name: 'メモを再読込', exact: true }).click();
    await page.getByText('最新のメモ一覧を取得できませんでした。表示は前回取得時の内容です。',{exact:true}).waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.querySelector('.memo-editor button[type=submit]')?.disabled===false);
    assert.equal(await editor.inputValue(), '未保存のメモ変更',
      'reloading after a successful write must recover the persisted edit');
    const finalResponse = await author.request.get(base + ('/api/admin/series/'+fixture.seriesA+'/memos'));
    assert.equal(finalResponse.status(), 200);
    const finalMemo = (await finalResponse.json()).find(memo => memo.id === created.id);
    assert.equal(finalMemo.body, '未保存のメモ変更');
    assert.ok(finalMemo.revision > created.revision);
    await author.close();
  } finally {
    await browser.close();
  }
});

test('author browser reorders only sibling chapters and protects unapplied changes', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-browser-order';
    async function create(kind, parentId, suffix) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details: {} } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const first = await create('chapter', part, 'first');
    const second = await create('chapter', part, 'second');
    const page = await author.newPage();
    const orderPath='/admin/series/'+series+'/stories/chapters';
    await page.goto(base + orderPath);
    const list = page.locator('.admin-node-grid tbody tr');
    await selectSiblings(page,part);
    assert.ok((await list.nth(0).innerText()).includes(prefix + '-first'));
    assert.ok((await list.nth(1).innerText()).includes(prefix + '-second'));
    await list.nth(0).getByRole('button', { name: '下へ' }).click();
    await orderApply(page).waitFor();
    assert.ok((await list.nth(0).innerText()).includes(prefix + '-second'));

    await page.locator('.kind-navigation a[href$="/stories/parts"]').click();
    await respondToAppDialog(page, false);
    assert.equal(new URL(page.url()).pathname, orderPath,
      'cancelling the discard dialog must retain unapplied ordering');
    assert.ok((await list.nth(0).innerText()).includes(prefix + '-second'));

    await page.getByRole('button', { name: '表示順を反映' }).click();
    await respondToAppDialog(page, true);
    await page.getByText('順序を反映しました。').waitFor();
    const response = await author.request.get(base + '/api/admin/nodes');
    assert.equal(response.status(), 200);
    const nodes = await response.json();
    const firstNode = nodes.find(node => node.id === first);
    const secondNode = nodes.find(node => node.id === second);
    assert.equal(firstNode?.order, 1);
    assert.equal(secondNode?.order, 0);
    assert.equal(firstNode?.draft.body, '');
    assert.equal(secondNode?.draft.body, '');
    await author.close();
  } finally {
    await browser.close();
  }
});

test('unsaved manuscript survives cancelled navigation and is discarded only after confirmation', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, fixture.chapter));
    const editor = page.getByRole('textbox', { name: '本文', exact: true });
    await editor.waitFor();
    const persisted = await editor.inputValue();
    const unsaved = persisted + '\n未保存の移動保護確認';
    const patches=[];
    page.on('request',req=>{
      if(req.method()==='PATCH' && new URL(req.url()).pathname==='/api/admin/nodes/'+fixture.chapter)patches.push(req.url());
    });
    await editor.fill(unsaved);
    await page.locator('main nav.topic-path a[href="/admin/series/' + fixture.seriesA + '/stories/chapters"]').click();
    await page.locator('dialog.eternalia-dialog[open]').waitFor();
    await page.waitForTimeout(1800); // Cross the chapter autosave deadline while the decision is pending.
    assert.deepEqual(patches,[]);
    await respondToAppDialog(page, false);
    assert.equal(new URL(page.url()).pathname, '/admin/series/' + fixture.seriesA + '/stories/chapters/' + fixture.chapter + '/edit',
      'cancelled navigation must stay in the manuscript editor');
    assert.equal(await editor.inputValue(), unsaved,
      'cancelled navigation must preserve unsaved manuscript input');
    await page.locator('main nav.topic-path a[href="/admin/series/' + fixture.seriesA + '/stories/chapters"]').click();
    await respondToAppDialog(page, true);
    await page.locator('.admin-node-grid').waitFor();
    await page.goto(await adminEditorUrl(page, base, fixture.chapter));
    await editor.waitFor();
    assert.equal(await editor.inputValue(), persisted,
      'confirmed discard must not persist unsaved manuscript input');
    await author.close();
  } finally {
    await browser.close();
  }
});

test('author manuscript editor fits narrow mobile viewports without horizontal overflow', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, fixture.chapter));
    const editor = page.getByRole('textbox', { name: '本文', exact: true });
    await editor.waitFor();
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 720 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      assert.ok(dimensions.content <= dimensions.viewport,
        'author editor must not overflow at ' + width + 'px: ' + JSON.stringify(dimensions));
      assert.ok(await editor.isVisible(), 'body editor must remain visible at ' + width + 'px');
      assert.ok(await page.getByRole('button', { name: '下書きを保存' }).isVisible(),
        'save action must remain visible at ' + width + 'px');
      if (process.env.HTTP_SCREENSHOT_DIR) {
        await mkdir(process.env.HTTP_SCREENSHOT_DIR, { recursive: true });
        await page.screenshot({
          path: join(process.env.HTTP_SCREENSHOT_DIR, 'studio-' + width + '.png'), fullPage: true,
        });
      }
    }
    await author.close();
  } finally {
    await browser.close();
  }
});

test('stale author editor reports revision conflict without overwriting the saved draft', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    async function create(kind, parentId, suffix) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: {
          kind, parentId,
          content: { title: fixture.prefix + '-conflict-' + suffix, body: '', details: {} },
        },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const chapter = await create('chapter', part, 'chapter');
    const firstPage = await author.newPage();
    const stalePage = await author.newPage();
    await firstPage.goto(await adminEditorUrl(firstPage, base, chapter));
    await stalePage.goto(await adminEditorUrl(stalePage, base, chapter));
    const firstEditor = firstPage.getByRole('textbox', { name: '本文', exact: true });
    const staleEditor = stalePage.getByRole('textbox', { name: '本文', exact: true });
    await firstEditor.waitFor();
    await staleEditor.waitFor();
    await firstEditor.fill('先に保存された本文');
    await firstPage.getByRole('button', { name: '下書きを保存' }).click();
    await firstPage.getByText('下書きを保存しました。').waitFor();
    await staleEditor.fill('競合して保存できない本文');
    await stalePage.getByRole('button', { name: '下書きを保存' }).click();
    await stalePage.getByRole('alert').waitFor();
    assert.equal(await stalePage.getByText('下書きを保存しました。').count(), 0,
      'stale editor must not claim a successful save');
    assert.equal(await staleEditor.inputValue(), '競合して保存できない本文',
      'failed save must retain the local text for conflict resolution');
    const response = await author.request.get(base + '/api/admin/nodes');
    assert.equal(response.status(), 200);
    const saved = (await response.json()).find(node => node.id === chapter);
    assert.equal(saved?.draft.body, '先に保存された本文',
      'revision conflict must not silently overwrite the first author save');
    await author.close();
  } finally {
    await browser.close();
  }
});

test('browser logout revokes synthetic author session and protected API access', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.logoutAuthorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const page = await author.newPage();
    page.on('dialog', dialog => dialog.accept());
    await page.goto(base + '/admin');
    await page.getByRole('button', { name: 'ログアウト', exact: true }).click();
    await page.getByRole('link', { name: 'Discordでログイン' }).waitFor();
    assert.equal((await author.request.get(base + '/api/admin/nodes')).status(), 401,
      'logout must revoke access to the author collection');
    const denied = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: {
        kind: 'series', parentId: null,
        content: { title: fixture.prefix + '-logout-denied', body: '', details: {} },
      },
    });
    assert.equal(denied.status(), 401, 'logout must reject protected writes');
    assert.equal((await author.cookies(base)).filter(cookie => cookie.name === 'eternalia_author').length, 0,
      'logout must remove the author cookie');
    const otherSession = await browser.newContext();
    await otherSession.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    assert.equal((await otherSession.request.get(base + '/api/admin/nodes')).status(), 200,
      'logging out one device must not revoke an independent author session');
    await otherSession.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('anonymous browser cannot access author workspace data or editing controls', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const anonymous = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await anonymous.newPage();
    for (const [path, privateSelector] of [
      ['/admin/series/' + fixture.seriesA + '/edit', '.studio-editor textarea'],
      [('/admin/series/'+fixture.seriesA+'/memos'), '.memo-editor'],
      ['/admin/series/' + fixture.seriesA + '/stories/volumes', '.admin-node-grid'],
      ['/admin/series/' + fixture.seriesA + '/publication', '.publication-list'],
    ]) {
      await page.goto(base + path);
      await page.getByRole('link', { name: 'Discordでログイン' }).waitFor();
      assert.equal(await page.locator(privateSelector).count(), 0,
        path + ' must not render private author controls without a session');
    }
    for (const path of ['/api/admin/nodes', ('/api/admin/series/'+fixture.seriesA+'/memos')]) {
      assert.equal((await anonymous.request.get(base + path)).status(), 401,
        path + ' must not expose private data');
    }
    await anonymous.close();
  } finally {
    await browser.close();
  }
});

test('authenticated non-author reader cannot enter the author workspace', { timeout: 90_000 }, async () => {
  // AC-19/22: valid synthetic session belongs to a different Discord identity.
  // This is not a real Discord OAuth2 login test.
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const reader = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await reader.addCookies([{
      name: 'eternalia_author', value: fixture.outsiderToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const page = await reader.newPage();
    await page.goto(base + '/admin/series/' + fixture.seriesA + '/edit');
    await page.getByRole('link', { name: 'Discordでログイン' }).waitFor();
    assert.equal(await page.locator('.studio-editor').count(), 0,
      'a signed-in reader must not receive author editing controls');
    assert.equal((await reader.request.get(base + '/api/admin/nodes')).status(), 401,
      'a signed-in reader must not read private author data');
    const publicPage = await page.goto(base + '/series/' + fixture.seriesA + '/stories');
    assert.equal(publicPage?.status(), 200,
      'non-author login must not prevent reading public content');
    assert.ok((await page.locator('body').innerText()).includes(fixture.prefix + '-world-A'));
    await reader.close();
  } finally {
    await browser.close();
  }
});

test('category preset editor copies only into newly created setting children', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-preset-browser';
    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function nodes() {
      const response = await author.request.get(base + '/api/admin/nodes');
      assert.equal(response.status(), 200);
      return response.json();
    }
    const series = await create('series', null, 'series');
    const page = await author.newPage();
    const admin = base + '/admin/series/' + series;
    const edit = (kind,id) => admin + '/settings/' + kind + '/' + id + '/edit';
    await page.goto(admin + '/create/category/' + series);
    let form = page.locator('form.create-form');
    await form.waitFor();
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await form.locator(':scope > label input[data-field="title"]').fill(prefix+'-category');
    let presets = form.locator('.presets-editor');
    await presets.getByRole('button', { name: '項目を追加' }).click();
    await presets.locator('input').first().fill('最初の項目');
    await presets.locator('textarea').first().fill('最初の本文');
    await presets.getByRole('button', { name: '項目を追加' }).click();
    await presets.locator('input').nth(1).fill('次の項目');
    await presets.locator('textarea').nth(1).fill('次の本文');
    let responsePromise = page.waitForResponse(r => r.request().method()==='POST' && new URL(r.url()).pathname==='/api/admin/nodes');
    await form.getByRole('button',{name:'作成',exact:true}).click();
    let response=await responsePromise;assert.equal(response.status(),201,await response.text());
    const category=(await response.json()).id;
    await page.waitForURL(edit('categories',category));
    assert.deepEqual(JSON.parse((await nodes()).find(n=>n.id===category).draft.details.presets),[
      {title:'最初の項目',body:'最初の本文'},{title:'次の項目',body:'次の本文'}]);
    // AC-47: the canonical route must reject an invalid child kind.
    await page.goto(admin + '/create/category/' + category);
    await page.getByText(/正しくありません/).first().waitFor();
    assert.equal(await page.locator('form.create-form').count(),0);
    await page.goto(admin + '/create/tip/' + category);
    form=page.locator('form.create-form');await form.waitFor();
    assert.equal(await form.getByText('最初の本文').count(),0);
    assert.deepEqual(await form.locator('.preset-preview li').allTextContents(),['最初の項目','次の項目']);
    assert.match(await form.locator('.preset-preview').innerText(),/作成時.*本文.*複製/);
    await form.locator(':scope > label input[data-field="title"]').fill(prefix+'-first-tip');
    responsePromise=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
    await form.getByRole('button',{name:'作成',exact:true}).click();response=await responsePromise;assert.equal(response.status(),201,await response.text());
    const firstTip=(await response.json()).id;await page.waitForURL(edit('tips',firstTip));
    const firstSections=(await nodes()).filter(n=>n.kind==='tipSection'&&n.parentId===firstTip).sort((a,b)=>a.order-b.order);
    assert.deepEqual(firstSections.map(n=>[n.draft.title,n.draft.body,n.isPublic,n.published]),[['最初の項目','最初の本文',false,null],['次の項目','次の本文',false,null]]);
    const firstSection=firstSections[0];
    let list=page.locator('.admin-editor-page .tip-section-list');
    // The outgoing creation page can briefly render the newly saved editor.
    // Observe the exact ordered list inside the incoming canonical edit page.
    await page.waitForFunction(expected => JSON.stringify(Array.from(document.querySelectorAll('.admin-editor-page .tip-section-list li .child-name'), link => link.textContent)) === JSON.stringify(expected), ['最初の項目','次の項目']);
    assert.equal(await page.locator('.preset-preview').count(),0);
    await list.getByRole('button',{name:'最初の項目',exact:true}).click();
    const sectionForm=list.locator('.section-draft');await sectionForm.locator('textarea[data-field="body"]').fill('独立して編集した本文');
    await sectionForm.getByRole('button',{name:'この項目を保存',exact:true}).click();
    await sectionForm.getByText('項目を保存しました。',{exact:true}).waitFor();
    assert.equal(page.url(),edit('tips',firstTip));
    await list.getByRole('button',{name:'設定項目を追加',exact:true}).click();
    await sectionForm.locator('input[data-field="title"]').fill('追加した設定項目');await sectionForm.locator('textarea[data-field="body"]').fill('追加した本文');
    responsePromise=page.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/api/admin/nodes');
    await sectionForm.getByRole('button',{name:'この項目を保存',exact:true}).click();response=await responsePromise;assert.equal(response.status(),201,await response.text());
    const added=(await response.json()).id;
    await list.getByRole('button',{name:'追加した設定項目',exact:true}).waitFor();
    const newSection=(await nodes()).find(n=>n.id===added);assert.equal(newSection.parentId,firstTip);assert.equal(newSection.draft.body,'追加した本文');assert.equal(newSection.published,null);
    assert.equal(page.url(),edit('tips',firstTip));
    assert.deepEqual(await page.locator('.tip-section-list li .child-name').allTextContents(),['最初の項目','次の項目','追加した設定項目']);
    // A later template edit must not change already-created, independently edited children.
    await page.goto(edit('categories',category));presets=page.locator('.presets-editor');await presets.locator('input').first().fill('更新後の項目');
    await page.getByRole('button',{name:'下書きを保存',exact:true}).click();
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
    const oldSection=(await nodes()).find(n=>n.id===firstSection.id);assert.equal(oldSection.draft.title,'最初の項目');assert.equal(oldSection.draft.body,'独立して編集した本文');assert.equal(oldSection.published,null);
    const secondTip=await create('tip',category,'second-tip');
    const secondSections=(await nodes()).filter(n=>n.kind==='tipSection'&&n.parentId===secondTip).sort((a,b)=>a.order-b.order);
    assert.deepEqual(secondSections.map(n=>[n.draft.title,n.draft.body]),[['更新後の項目','最初の本文'],['次の項目','次の本文']]);
    await author.close();
  } finally {
    await browser.close();
  }
});

test('related setting links exclude hidden targets from public projection', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-tip-links-browser';
    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function publish(id, revision = 1) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: revision },
      });
      assert.equal(response.status(), 200);
    }
    const series = await create('series', null, 'series');
    const category = await create('category', series, 'category', { presets: '[]' });
    const source = await create('tip', category, 'source');
    const target = await create('tip', category, 'target');
    for (const id of [series, category, target]) await publish(id);
    const foreignSeries = await create('series', null, 'foreign-series');
    const foreignTagResponse = await author.request.post(base + '/api/admin/series/' + foreignSeries + '/masters/tags', {
      headers:{ Origin:base },data:{group:'tip',name:'別シリーズ',order:0},
    });
    assert.equal(foreignTagResponse.status(),201,await foreignTagResponse.text());
    const foreignTag = await foreignTagResponse.json();
    const legacyTagResponse = await author.request.post(base + '/api/admin/masters/tags', {
      headers:{ Origin:base },data:{group:'tip',name:'旧未所属',order:0},
    });
    assert.equal(legacyTagResponse.status(),404,'legacy creation must be unavailable');
    const catalogTags = [];
    for (const name of ['人物','地名']) {
      const response = await author.request.post(base + '/api/admin/series/' + series + '/masters/tags', {
        headers:{ Origin:base },data:{group:'tip',name,order:catalogTags.length},
      });
      assert.equal(response.status(),201,await response.text());
      catalogTags.push(await response.json());
    }
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, source));
    const links = page.locator('.tip-links-editor');
    const options = await openCandidates(links.locator('.tag-add'));
    await options.filter({hasText:'人物'}).waitFor({state:'attached'});
    const tagIdsInPicker = await options.evaluateAll(items => items.map(item => item.dataset.candidateId).filter(Boolean));
    assert.deepEqual(tagIdsInPicker, catalogTags.map(tag => tag.id));
    assert.ok(!tagIdsInPicker.includes(foreignTag.id));
    assert.equal(await links.getByRole('link',{name:'タグ管理',exact:true}).getAttribute('href'), '/admin/series/' + series + '/masters/tags');
    await chooseCandidate(links.locator('.tag-add'),catalogTags[0].id);
    const form=page.locator('.studio-editor form');
    await form.locator('input[data-field="title"]').fill(prefix+'-edited-source');
    await form.locator('textarea').fill('タグ管理からの復帰で保持する未保存の設定本文');
    await chooseCandidate(links.locator('.related-add'),target);
    const manage=links.getByRole('link',{name:'タグ管理',exact:true});
    // The page uses smooth scrolling. Observe the actual activation boundary,
    // after Playwright's actionability scrolling, not a preceding transient frame.
    await manage.evaluate(element=>element.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
    await manage.evaluate(element=>element.addEventListener('click',()=>{
      window.__tagReturnActivationScroll={x:window.scrollX,y:window.scrollY};
    },{capture:true,once:true}));
    await manage.click();
    const scrollBefore=await page.evaluate(()=>window.__tagReturnActivationScroll);
    assert.ok(scrollBefore && Number.isFinite(scrollBefore.x) && Number.isFinite(scrollBefore.y),'actual tag management activation observed');
    const manager=page.locator('dialog.tag-management-dialog[open]');
    await manager.getByRole('button',{name:/新規入力$/}).click();
    assert.equal(await manager.getByLabel('新規タグ用途').inputValue(),'tip');
    await manager.getByRole('textbox',{name:'新規名称'}).fill('復帰検証用');
    await manager.getByRole('button',{name:'保存',exact:true}).click();
    await manager.getByText('項目を追加しました。',{exact:true}).waitFor();
    await manager.getByRole('button',{name:'編集に戻る',exact:true}).click();
    await manager.waitFor({state:'hidden'});
    assert.equal(page.url(),await adminEditorUrl(page, base, source));
    assert.equal(await form.locator('input[data-field="title"]').inputValue(),prefix+'-edited-source');
    assert.equal(await form.locator('textarea').inputValue(),'タグ管理からの復帰で保持する未保存の設定本文');
    assert.equal(await links.locator('.related-list li').getAttribute('data-related-id'),target);
    assert.ok((await links.locator('.tag-list').innerText()).includes('人物'));
    // Observe the restored viewport after the parent has rendered the new
    // catalog and the dialog has been removed; do not change the tolerance.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const scrollAfter=await page.evaluate(()=>({x:window.scrollX,y:window.scrollY,
      width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,
      viewportWidth:window.innerWidth,viewportHeight:window.innerHeight}));
    assert.ok(Math.abs(scrollAfter.x-scrollBefore.x)<=2&&Math.abs(scrollAfter.y-scrollBefore.y)<=2,
      'parent scroll is retained: '+JSON.stringify({before:scrollBefore,after:scrollAfter}));
    await openCandidates(links.locator('.tag-add'));
    await options.filter({hasText:'復帰検証用'}).waitFor();
    const unchanged=(await (await author.request.get(base+'/api/admin/nodes')).json()).find(node=>node.id===source);
    assert.equal(unchanged.draft.title,prefix+'-source');
    assert.equal(unchanged.draft.body,'');
    await chooseCandidate(links.locator('.tag-add'),catalogTags[1].id);
    assert.ok(!(await candidateIds(links.locator('.related-add'))).includes(target));
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + source)).status(), 404);
    await publishFromEditor(page);

    const visibleResponse = await anonymous.request.get(base + '/api/public/items/' + source);
    assert.equal(visibleResponse.status(), 200);
    const visible = (await visibleResponse.json()).content.details;
    assert.deepEqual(JSON.parse(visible.tags), ['人物', '地名']);
    assert.deepEqual(JSON.parse(visible.relatedTips).map(item => item.id), [target]);

    const hideResponse = await author.request.post(base + '/api/admin/nodes/' + target + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hideResponse.status(), 200);
    const hiddenResponse = await anonymous.request.get(base + '/api/public/items/' + source);
    assert.equal(hiddenResponse.status(), 200);
    assert.deepEqual(JSON.parse((await hiddenResponse.json()).content.details.relatedTips), [],
      'private target must not leak through public related settings');
    const adminResponse = await author.request.get(base + '/api/admin/nodes');
    assert.equal(adminResponse.status(), 200);
    const authorSource = (await adminResponse.json()).find(node => node.id === source);
    assert.deepEqual(JSON.parse(authorSource.draft.details.relatedTipIds), [target],
      'hiding the target must not delete the author relationship');
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('language editor persists character adjacency and word classes before publication', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-language-browser';
    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const language = await create('language', series, 'language', { characters: '[]', wordClasses: '[]' });
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, language));
    const structure = page.locator('.language-structure');
    await structure.getByRole('button', { name: '文字を追加' }).first().click();
    await structure.getByRole('button', { name: '文字を追加' }).first().click();
    const entries = structure.locator(':scope > fieldset').first().locator('.symbol-entry');
    await entries.nth(0).locator('button[aria-expanded="false"]').click();
    await entries.nth(0).locator('input').nth(0).fill('a');
    await entries.nth(0).locator('input').nth(1).fill('a');
    await entries.nth(1).locator('input').nth(0).fill('b');
    await entries.nth(1).locator('button[aria-expanded="false"]').click();
    await entries.nth(1).locator('input').nth(1).fill('b');
    await entries.nth(0).locator('button[aria-expanded="false"]').click();
    await structure.locator('.following-grid').first().locator('input').nth(1).check();
    await structure.getByRole('button', { name: '品詞を追加' }).first().click();
    const wordClass = structure.locator(':scope > fieldset').nth(1).locator('.symbol-entry');
    await wordClass.locator('input').fill('名詞');
    await wordClass.locator('textarea').fill('物事の名称');
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();

    const adminResponse = await author.request.get(base + '/api/admin/nodes');
    assert.equal(adminResponse.status(), 200);
    const draft = (await adminResponse.json()).find(node => node.id === language).draft.details;
    const chars = JSON.parse(draft.characters);
    const classes = JSON.parse(draft.wordClasses);
    assert.deepEqual(chars.map(entry => entry.glyph), ['a', 'b']);
    assert.deepEqual(chars[0].nextIds, [chars[1].id]);
    assert.deepEqual(classes.map(entry => entry.name), ['名詞']);
    assert.equal(classes[0].description, '物事の名称');

    for (const [id, revision] of [[series, 1], [language, 2]]) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: revision },
      });
      assert.equal(response.status(), 200);
    }
    const publicResponse = await anonymous.request.get(base + '/api/public/items/' + language);
    assert.equal(publicResponse.status(), 200);
    const published = (await publicResponse.json()).content.details;
    assert.deepEqual(JSON.parse(published.characters), chars);
    assert.deepEqual(JSON.parse(published.wordClasses), classes);
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('anonymous search finds published words but never private or unpublished text', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const anonymous = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await anonymous.newPage();
    await page.goto(base + '/search?series=' + fixture.seriesA);
    const query = page.getByLabel('検索語');
    const domain = page.locator('#public-search-domain');
    await query.fill(fixture.prefix + '-visible-word');
    const wordLink = page.getByRole('link', { name: fixture.prefix + '-visible-word', exact: true });
    await wordLink.waitFor();
    await domain.selectOption('tips');
    assert.equal(await wordLink.count(), 0, 'dictionary word must be excluded from settings filter');
    await domain.selectOption('dictionaries');
    await wordLink.waitFor();
    await domain.selectOption('all');

    await query.fill(fixture.prefix + '-private-content');
    await page.getByText('条件に一致する公開資料はありません。').waitFor();
    assert.ok(!(await page.locator('body').innerText()).includes(fixture.prefix + '-private-tip'));
    await query.fill(fixture.prefix + '-unpublished');
    await page.getByText('条件に一致する公開資料はありません。').waitFor();
    assert.ok(!(await page.locator('body').innerText()).includes(fixture.prefix + '-unpublished-tip'));
    await anonymous.close();
  } finally {
    await browser.close();
  }
});

test('reader renders semantic ruby and keyboard-operable page boundaries', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const prefix = fixture.prefix + '-reader-ruby';
    async function create(kind, parentId, suffix, body = '') {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body, details: {} } },
      });
      assert.equal(response.status(), 201);
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const chapter = await create('chapter', part, 'chapter', '一頁｜漢字《かんじ》[[page]]二頁');
    for (const id of [series, volume, part, chapter]) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200);
    }
    const page = await anonymous.newPage();
    await page.goto(base + '/series/' + series + '/stories/' + volume + '/parts/' + part + '/chapters/' + chapter);
    const body = page.locator('.rich-content .rich-body');
    // Before hydration the non-JS fallback exposes every page.
    await page.locator('.reading-pages[data-position="top"]').waitFor();
    await page.locator('ruby rt', { hasText: 'かんじ' }).waitFor();
    assert.ok((await body.innerText()).includes('一頁'));
    assert.ok(!(await body.innerText()).includes('二頁'));
    const previous = page.locator('.reading-pages[data-position="top"]').getByRole('button', { name: '前のページ' });
    const next = page.locator('.reading-pages[data-position="top"]').getByRole('button', { name: '次のページ' });
    assert.equal(await previous.isDisabled(), true);
    await next.focus();
    await next.press('Enter');
    assert.ok((await body.innerText()).includes('二頁'));
    assert.ok(!(await body.innerText()).includes('一頁'));
    assert.equal(await next.isDisabled(), true);
    await previous.click();
    assert.ok((await body.innerText()).includes('一頁'));
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('published descendants are hidden by private ancestors across all four domains', { timeout: 120_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const prefix = fixture.prefix + '-ancestor-visibility';

    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: {
          kind, parentId,
          content: { title: prefix + '-' + suffix, body: prefix + '-body-' + suffix, details },
        },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, 'publish ' + id + ': ' + await response.text());
    }
    async function visibility(id, isPublic, publicSince = null) {
      const list = await author.request.get(base + '/api/admin/nodes');
      assert.equal(list.status(), 200);
      const node = (await list.json()).find(item => item.id === id);
      assert.ok(node, 'author must retain access to hidden node ' + id);
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/visibility', {
        headers: { Origin: base },
        data: { expectedRevision: node.revision, isPublic, publicSince },
      });
      assert.equal(response.status(), 200, 'set visibility ' + id + ': ' + await response.text());
    }
    async function expectPublic(id, expected, context) {
      const response = await anonymous.request.get(base + '/api/public/items/' + id);
      assert.equal(response.status(), expected ? 200 : 404, context);
      if (expected) {
        const item = await response.json();
        if (item.kind === 'word') {
          assert.equal(item.content.title, prefix + '-word');
          assert.equal(Object.hasOwn(item.content,'body'), false);
        } else assert.ok(item.content.body.startsWith(prefix + '-body-'),
          context + ': published snapshot must remain intact');
      }
    }

    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const chapter = await create('chapter', part, 'chapter');
    const category = await create('category', series, 'category', { presets: '[]' });
    const tip = await create('tip', category, 'tip');
    const section = await create('tipSection', tip, 'section');
    const sectionSibling = await create('tipSection', tip, 'section-sibling');
    const language = await create('language', series, 'language', {
      characters: '[]', wordClasses: '[]',
    });
    const word = await create('word', language, 'word', { meanings: '[]' });
    const grammar = await create('grammar', language, 'grammar');
    const grammarSibling = await create('grammar', language, 'grammar-sibling');
    const period = await create('periodization', series, 'period');
    const event = await create('event', period, 'event', { year: '1' });
    const eventSibling = await create('event', period, 'event-sibling', { year: '2' });
    const nodes = [series, volume, part, chapter, category, tip, section, sectionSibling,
      language, word, grammar, grammarSibling, period, event, eventSibling];
    for (const id of nodes) await publish(id);
    const leaves = [chapter, section, sectionSibling, word, grammar, grammarSibling, event, eventSibling];
    for (const id of leaves) await expectPublic(id, true, 'all ancestors initially published');

    // PB-10/11: one private series must hide every descendant, regardless of
    // its own public flag and previously published snapshot.
    await visibility(series, false);
    for (const id of leaves) await expectPublic(id, false, 'private series blocks descendant ' + id);
    const page = await anonymous.newPage();
    for (const [id, route, suffix] of [
      [chapter, '/series/' + series + '/stories/' + volume + '/parts/' + part + '/chapters/', 'chapter'],
      [section, '/series/' + series + '/settings/' + category + '/' + tip + '/sections/', 'section'],
      [word, '/series/' + series + '/dictionaries/' + language + '/words/', 'word'],
      [event, '/series/' + series + '/timeline/periods/' + period + '/events/', 'event'],
    ]) {
      await page.goto(base + route + id);
      assert.ok(!(await page.locator('body').innerText()).includes(prefix + '-' + suffix),
        'private ancestor must not leak ' + suffix + ' in direct reader page');
    }
    await page.goto(base + '/search?series=' + series);
    // A private series cannot establish a search scope. The unavailable state
    // must not expose its title, inputs or search results.
    await page.getByRole('alert').waitFor();
    assert.equal(await page.getByLabel('検索語').count(), 0);
    assert.equal(await page.getByRole('link', { name: prefix + '-word', exact: true }).count(), 0,
      'private ancestor must hide word from anonymous search');
    assert.ok(!(await page.locator('body').innerText()).includes(prefix + '-word'),
      'private ancestor must not leak word title in anonymous search');

    await visibility(series, true);
    for (const id of leaves) await expectPublic(id, true, 'series restoration must preserve snapshots');

    // Intermediate ancestors must hide only their own subtree.
    await visibility(language, false);
    await expectPublic(word, false, 'private language blocks word');
    await expectPublic(grammar, false, 'private language blocks grammar');
    await expectPublic(grammarSibling, false, 'private language blocks sibling grammar');
    await expectPublic(chapter, true, 'private language must not affect story');
    await visibility(language, true);
    await expectPublic(word, true, 'word reappears when language is restored');

    await visibility(tip, false);
    await expectPublic(section, false, 'private setting blocks its section');
    await expectPublic(sectionSibling, false, 'private setting blocks sibling section');
    await expectPublic(event, true, 'private setting must not affect timeline');
    await visibility(tip, true);
    await expectPublic(section, true, 'setting section reappears');

    await visibility(period, false);
    await expectPublic(event, false, 'private period blocks event');
    await expectPublic(eventSibling, false, 'private period blocks sibling event');
    await expectPublic(chapter, true, 'private period must not affect story');
    await visibility(period, true);
    await expectPublic(event, true, 'event reappears when period is restored');

    // PB-12: restoring a parent must never override a child's own private flag.
    await visibility(word, false);
    await visibility(language, false);
    await visibility(language, true);
    await expectPublic(word, false, 'private child remains hidden after parent restoration');
    await expectPublic(grammar, true, 'public sibling remains visible after parent restoration');
    await visibility(word, true);
    await expectPublic(word, true, 'explicitly restored child retains published content');

    // AC-35/51, AC-52, AC-44: individual privacy must not hide public siblings.
    await visibility(section, false);
    await expectPublic(section, false, 'private setting section stays hidden');
    await expectPublic(sectionSibling, true, 'public setting section sibling remains readable');
    await visibility(section, true);
    await expectPublic(section, true, 'setting section can be restored independently');

    await visibility(grammar, false);
    await expectPublic(grammar, false, 'private grammar stays hidden');
    await expectPublic(grammarSibling, true, 'public grammar sibling remains readable');
    await visibility(grammar, true);
    await expectPublic(grammar, true, 'grammar can be restored independently');

    await visibility(event, false);
    await expectPublic(event, false, 'private event stays hidden');
    await expectPublic(eventSibling, true, 'public event sibling remains readable');
    await visibility(event, true);
    await expectPublic(event, true, 'event can be restored independently');

    // PB-05: a future publication date on a published ancestor must hide
    // all descendants until the ancestor becomes effective again.
    await visibility(series, true, Date.UTC(2100, 0, 1));
    for (const id of leaves) {
      await expectPublic(id, false, 'future-scheduled ancestor blocks descendant ' + id);
    }
    await visibility(series, true);
    for (const id of leaves) {
      await expectPublic(id, true, 'clearing ancestor schedule restores published descendant ' + id);
    }

    // AC-45: a future-scheduled period must block its events but not the story.
    await visibility(period, true, Date.UTC(2100, 0, 1));
    await expectPublic(event, false, 'scheduled period blocks its first event');
    await expectPublic(eventSibling, false, 'scheduled period blocks its second event');
    await expectPublic(chapter, true, 'scheduled period must not hide unrelated story');
    await visibility(period, true);
    await expectPublic(event, true, 'clearing period schedule restores first event');
    await expectPublic(eventSibling, true, 'clearing period schedule restores second event');
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('dictionary browser keeps identical spellings separate by language filter', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext({ viewport: { width: 390, height: 844 } });
    // Keep the distinguishing A/B within the 65-grapheme definition excerpt.
    const prefix = 'homographs-' + crypto.randomUUID();
    const wordTitle = prefix + '-同綴語';
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, prefix + '-series');
    async function homograph(suffix) {
      const pos = crypto.randomUUID();
      const language = await create('language', series, prefix + '-language-' + suffix, {
        wordClasses: JSON.stringify([{id:pos,name:'名詞',description:''}]),
      });
      const word = await create('word', language, wordTitle, {
        meanings: JSON.stringify([{id:crypto.randomUUID(),partOfSpeechId:pos,definition:prefix+'-meaning-'+suffix,etymologies:[]}]),
      });
      return [language, word];
    }
    const [languageA, wordA] = await homograph('A');
    const [languageB, wordB] = await homograph('B');
    for (const id of [series, languageA, languageB, wordA, wordB]) await publish(id);

    const page = await anonymous.newPage();
    // Reader hierarchy owns word lists by Language; there is no cross-language
    // language dropdown on this page. The same spelling must resolve separately.
    await page.goto(base + '/series/' + series + '/dictionaries');
    await page.getByRole('link', { name: prefix + '-language-A', exact: true }).waitFor();
    await page.getByRole('link', { name: prefix + '-language-B', exact: true }).waitFor();
    const words = page.getByRole('link', { name: wordTitle, exact: true });
    for (const [language, word, meaning, otherMeaning] of [
      [languageA, wordA, 'meaning-A', 'meaning-B'],
      [languageB, wordB, 'meaning-B', 'meaning-A'],
    ]) {
      await page.goto(base + '/series/' + series + '/dictionaries/' + language);
      await page.getByLabel('単語を検索').fill(wordTitle);
      await words.first().waitFor();
      assert.equal(await words.count(), 1, 'a language list contains only its own spelling');
      const link = new URL(await words.first().getAttribute('href'), base);
      assert.equal(link.origin, base);
      assert.equal(link.pathname, '/series/' + series + '/dictionaries/' + language + '/words/' + word);
      assert.deepEqual([...link.searchParams], [['q', wordTitle]]);
      const text = await page.locator('main').innerText();
      assert.ok(text.includes(prefix + '-' + meaning));
      assert.ok(!text.includes(prefix + '-' + otherMeaning));
    }
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('AC-09: duplicate registration rejects with existing word, then redirects unsaved meaning to matching POS', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anon = await browser.newContext();
    const prefix = fixture.prefix + '-duplicate-spelling';
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, prefix + '-series');
    const nounId = randomUUID();
    const language = await create('language', series, prefix + '-language', {
      wordClasses: JSON.stringify([{ id: nounId, name: '名詞', description: '' }]),
    });
    const otherLanguage = await create('language', series, prefix + '-other-language');
    const title = prefix + '-same';
    const originalMeanings = [{id: randomUUID(),partOfSpeechId:nounId,definition:'元の意味',etymologies:[]}];
    const word = await create('word', language, title, {meanings:JSON.stringify(originalMeanings)});
    for (const id of [series, language, word]) await publish(id);
    const originalPublic = await (await anon.request.get(base + '/api/public/items/' + word)).json();
    const rejected = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind:'word', parentId:language, content: {title,body:'',details:{}} },
    });
    assert.equal(rejected.status(), 409, await rejected.text());
    const conflict = await rejected.json();
    assert.equal(conflict.code, 'duplicate-spelling');
    assert.equal(conflict.existingWordId, word);
    const sameInOtherLanguage = await create('word', otherLanguage, title);
    assert.notEqual(sameInOtherLanguage, word);

    const page = await author.newPage();
    await page.goto(base + '/admin/series/' + series + '/create/word/' + language);
    await page.locator('form.create-form').waitFor();
    await page.getByRole('textbox', {name:'綴り'}).fill(title);
    await page.getByRole('combobox', {name:'新しい意味の品詞'}).selectOption(nounId);
    await page.getByRole('textbox', {name:'新しい意味・説明'}).fill('追加した未保存の名詞');
    await page.getByRole('button', {name:'作成',exact:true}).click();
    await page.getByRole('alert').getByText('同じ言語に同じスペルが登録済みのため、新規登録できません。既存単語の編集に移りました。追記内容は未保存です。').waitFor();
    await page.getByRole('heading', {name:title+'を編集'}).waitFor();
    const meanings = page.locator('.word-meaning');
    assert.equal(await meanings.count(), 2);
    assert.equal(await meanings.nth(0).getByRole('textbox', {name:'意味・説明'}).inputValue(), '元の意味');
    assert.equal(await meanings.nth(1).getByRole('textbox', {name:'意味・説明'}).inputValue(), '追加した未保存の名詞');
    assert.equal(await meanings.nth(1).locator('select').first().inputValue(), nounId);
    const authorList = await (await author.request.get(base + '/api/admin/nodes')).json();
    const persisted = authorList.find(node => node.id === word);
    assert.deepEqual(JSON.parse(persisted.draft.details.meanings), originalMeanings,
      'rejecting a duplicate must leave the original draft intact until explicit save');
    assert.deepEqual((await (await anon.request.get(base + '/api/public/items/' + word)).json()).content,
      originalPublic.content, 'duplicate attempt must leave the existing public snapshot intact');
    await page.getByRole('button', {name:'下書きを保存'}).click();
    await page.getByText('下書きを保存しました。').waitFor();
    const afterSave = (await (await author.request.get(base + '/api/admin/nodes')).json())
      .find(node => node.id === word);
    assert.equal(JSON.parse(afterSave.draft.details.meanings).length,2);
    assert.deepEqual((await (await anon.request.get(base + '/api/public/items/' + word)).json()).content,
      originalPublic.content, 'explicit draft save must not publish the proposed meaning');
    await page.close();
    await author.close();
    await anon.close();
  } finally {
    await browser.close();
  }
});

test('LG-08: author editor warns about retained published spelling, then clears after soft deletion', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-editor-spelling-collision';
    async function create(kind, parentId, title) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base }, data: { kind, parentId, content: { title, body: '', details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function getNode(id) {
      const response = await author.request.get(base + '/api/admin/nodes');
      assert.equal(response.status(), 200);
      const result = (await response.json()).find(node => node.id === id);
      assert.ok(result, 'author library must contain ' + id);
      return result;
    }
    async function update(id, path, data) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + path, {
        headers: { Origin: base }, data,
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, prefix + '-series');
    const language = await create('language', series, prefix + '-language');
    const publishedSpelling = prefix + '-X';
    const originalId = await create('word', language, publishedSpelling);
    for (const id of [series, language, originalId]) {
      await update(id, '/publish', { expectedRevision: (await getNode(id)).revision });
    }
    const editSource = await getNode(originalId);
    const rename = await author.request.patch(base + '/api/admin/nodes/' + originalId, {
      headers: { Origin: base },
      data: { expectedRevision: editSource.revision, content: { ...editSource.draft, title: prefix + '-Y' } },
    });
    assert.equal(rename.status(), 200, await rename.text());
    const editorId = await create('word', language, prefix + '-editor');
    const originalReader = await author.request.get(base + '/api/public/items/' + originalId);
    assert.equal(originalReader.status(), 200);
    assert.equal((await originalReader.json()).content.title, publishedSpelling);

    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, editorId));
    await page.getByRole('heading', { name: prefix + '-editor'+'を編集' }).waitFor();
    const input = page.getByRole('textbox', { name: '綴り', exact: true });
    await input.fill(publishedSpelling);
    const warning = page.locator('.spelling-warnings').getByText('同じ言語内に同じスペルの単語が登録されています。保存できません。');
    await warning.waitFor();
    await input.fill(prefix + '-free');
    await page.locator('.spelling-warnings').waitFor({ state: 'detached' });
    await input.fill(publishedSpelling);
    await warning.waitFor();
    await input.fill(prefix + '-editor');
    await page.locator('.spelling-warnings').waitFor({ state: 'detached' });

    // CM-08: the very same diagnostic is displayed in the selected UI language.
    await author.addCookies([{ name: 'eternalia-ui-language', value: 'en', url: base, sameSite: 'Lax' }]);
    await page.reload();
    const englishInput = page.getByRole('textbox', { name: 'Spelling', exact: true });
    await englishInput.waitFor();
    await englishInput.fill(publishedSpelling);
    await page.locator('.spelling-warnings').getByText(
      'A word with the same spelling already exists in this language. You cannot save this spelling.',
    ).waitFor();
    await englishInput.fill(prefix + '-editor');
    await page.locator('.spelling-warnings').waitFor({ state: 'detached' });
    await author.addCookies([{ name: 'eternalia-ui-language', value: 'ja', url: base, sameSite: 'Lax' }]);
    await page.reload();
    await page.getByRole('heading', { name: prefix + '-editor'+'を編集' }).waitFor();

    await update(originalId, '/visibility', {
      expectedRevision: (await getNode(originalId)).revision, isPublic: false, publicSince: null,
    });
    await page.reload();
    await page.getByRole('heading', { name: prefix + '-editor'+'を編集' }).waitFor();
    await page.getByRole('textbox', { name: '綴り', exact: true }).fill(publishedSpelling);
    await warning.waitFor();
    await page.getByRole('textbox', { name: '綴り', exact: true }).fill(prefix + '-editor');
    await page.locator('.spelling-warnings').waitFor({ state: 'detached' });
    await update(originalId, '/soft-delete', {
      expectedRevision: (await getNode(originalId)).revision,
    });
    await page.reload();
    await page.getByRole('heading', { name: prefix + '-editor'+'を編集' }).waitFor();
    await page.getByRole('textbox', { name: '綴り', exact: true }).fill(publishedSpelling);
    await page.locator('.spelling-warnings').waitFor({ state: 'detached' });
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('two same-class word meanings retain independent etymologies through draft and publication', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-two-meanings';
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function publicMeanings(word) {
      const response = await anonymous.request.get(base + '/api/public/items/' + word);
      assert.equal(response.status(), 200);
      return JSON.parse((await response.json()).content.details.meanings);
    }
    const series = await create('series', null, prefix + '-series');
    const nounId = randomUUID();
    const language = await create('language', series, prefix + '-language', {
      wordClasses: JSON.stringify([{ id: nounId, name: '名詞', description: '' }]),
    });
    const word = await create('word', language, prefix + '-word', { meanings: '[]' });
    for (const id of [series, language]) await publish(id);
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, word));
    await page.getByRole('button', { name: '意味を追加' }).first().click();
    await page.getByRole('button', { name: '意味を追加' }).first().click();
    const meanings = page.locator('.word-meaning');
    assert.equal(await meanings.count(), 2);
    for (const [index, definition, origin] of [
      [0, '第一の意味', '第一の語源'],
      [1, '第二の意味', '第二の語源'],
    ]) {
      const meaning = meanings.nth(index);
      await meaning.locator('select').first().selectOption(nounId);
      await meaning.getByRole('textbox', { name: '意味・説明' }).fill(definition);
      await meaning.getByRole('button', { name: '語源を追加' }).first().click();
      await meaning.getByRole('textbox', { name: '語源の説明' }).fill(origin);
    }
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + word)).status(), 404);
    await page.reload();
    await meanings.nth(1).waitFor();
    assert.equal(await meanings.nth(0).getByRole('textbox', { name: '意味・説明' }).inputValue(), '第一の意味');
    assert.equal(await meanings.nth(1).getByRole('textbox', { name: '語源の説明' }).inputValue(), '第二の語源');
    await publishFromEditor(page);
    const first = await publicMeanings(word);
    assert.equal(first.length, 2);
    assert.deepEqual(first.map(item => item.partOfSpeech), ['名詞', '名詞']);
    assert.deepEqual(first.map(item => item.definition), ['第一の意味', '第二の意味']);
    assert.deepEqual(first.map(item => item.etymologies[0].note), ['第一の語源', '第二の語源']);
    assert.notEqual(first[0].id, first[1].id);
    assert.notEqual(first[0].etymologies[0].id, first[1].etymologies[0].id);

    await meanings.nth(0).getByRole('textbox', { name: '意味・説明' }).fill('更新後の第一義');
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    assert.deepEqual(await publicMeanings(word), first, 'unpublished edit must not affect public meanings');
    await publishFromEditor(page);
    const second = await publicMeanings(word);
    assert.equal(second[0].definition, '更新後の第一義');
    assert.deepEqual(second[1], first[1], 'second sense and its etymology must remain unchanged');
    assert.equal(second[0].id, first[0].id);
    assert.deepEqual(second[0].etymologies, first[0].etymologies);
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('G14: etymology links remain in meaning order; hidden destinations return 404 without draft leakage', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{ name: 'eternalia_author', value: fixture.authorToken, url: base, httpOnly: true, sameSite: 'Lax' }]);
    const anonymous = await browser.newContext();
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', { headers: { Origin: base }, data: { kind, parentId, content: { title, body: '', details } } });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id, expectedRevision = 1) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', { headers: { Origin: base }, data: { expectedRevision } });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, fixture.prefix + '-etymology-g14');
    const nounId = randomUUID();
    const language = await create('language', series, 'source', { wordClasses: JSON.stringify([{ id: nounId, name: '名詞', description: '' }]) });
    const originLanguage = await create('language', series, 'origin');
    const al = await create('word', originLanguage, 'al');
    const era = await create('word', originLanguage, 'era');
    const word = await create('word', language, 'source-word', { meanings: JSON.stringify([{ id: randomUUID(), partOfSpeechId: nounId, definition: '複合語', etymologies: [{ id: randomUUID(), languageId: originLanguage, wordId: al, note: '空' }, { id: randomUUID(), languageId: originLanguage, wordId: era, note: '流れ' }] }]) });
    for (const id of [series, language, originLanguage, era, word]) await publish(id);
    const page = await anonymous.newPage();
    await page.goto(base + '/jump/' + word);
    const line = page.locator('.meaning-origins');
    await line.waitFor();
    assert.equal((await line.innerText()).replace(/\s+/g, ' ').trim(), '語源: al(空) + era(流れ)');
    assert.deepEqual(await line.getByRole('link').allTextContents(), ['al','era']);
    assert.deepEqual(await line.getByRole('link').evaluateAll(links => links.map(a => a.getAttribute('href'))), ['/jump/' + al, '/jump/' + era]);
    assert.equal((await anonymous.request.get(base + '/jump/' + al)).status(), 404);
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + al)).status(), 404);
    await line.getByRole('link', { name: 'al', exact: true }).click();
    await page.waitForURL('**/jump/' + al);
    assert.equal(await page.locator('h1').count(), 1);
    const edit = await author.request.patch(base + '/api/admin/nodes/' + al, { headers: { Origin: base }, data: { expectedRevision: 1, content: { title: 'private-new-spelling', body: '', details: {} } } });
    assert.equal(edit.status(), 200, await edit.text());
    await page.goto(base + '/jump/' + word);
    assert.equal((await line.innerText()).replace(/\s+/g, ' ').trim(), '語源: al(空) + era(流れ)');
    await publish(al, 2);
    await page.reload();
    assert.equal((await line.innerText()).replace(/\s+/g, ' ').trim(), '語源: private-new-spelling(空) + era(流れ)');
    const hidden = await author.request.post(base + '/api/admin/nodes/' + al + '/visibility', { headers: { Origin: base }, data: { expectedRevision: 3, isPublic: false, publicSince: null } });
    assert.equal(hidden.status(), 200, await hidden.text());
    await page.reload();
    assert.equal((await line.innerText()).replace(/\s+/g, ' ').trim(), '語源: al(空) + era(流れ)');
    assert.equal((await anonymous.request.get(base + '/jump/' + al)).status(), 404);
  } finally { await browser.close(); }
});


test('author references unpublished settings and words without losing unsaved manuscript', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-reference-during-writing';
    async function create(kind, parentId, suffix, body = '', details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body, details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const part = await create('part', volume, 'part');
    const chapter = await create('chapter', part, 'chapter');
    const category = await create('category', series, 'category');
    const tip = await create('tip', category, 'tip', '作者限定の設定本文');
    const pos = crypto.randomUUID();
    const language = await create('language', series, 'language', '', {
      wordClasses: JSON.stringify([{id:pos,name:'名詞',description:''}]),
    });
    const word = await create('word', language, 'word', '', {
      meanings: JSON.stringify([{id:crypto.randomUUID(),partOfSpeechId:pos,definition:'作者限定の語義',etymologies:[]}]),
    });

    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, chapter));
    const manuscript = page.getByRole('textbox', { name: '本文', exact: true });
    const unsaved = prefix + '-まだ保存していない原稿';
    await manuscript.fill(unsaved);
    const reference = page.locator('.author-reference');
    if(await reference.locator('.reference-trigger').isVisible())await reference.locator('.reference-trigger').click();
    await reference.getByLabel('検索').fill(prefix + '-tip');
    await reference.getByRole('button', { name: '設定：' + prefix + '-tip - ' + prefix + '-category', exact: true }).click();
    assert.ok((await reference.locator('.reference-detail').innerText()).includes('作者限定の設定本文'));
    assert.equal(await manuscript.inputValue(), unsaved, 'setting lookup must not replace manuscript buffer');

    await reference.locator('.reference-back').click();
    await reference.getByLabel('種類').selectOption('word');
    await reference.getByLabel('検索').fill(prefix + '-word');
    await reference.getByRole('button', { name: '単語：' + prefix + '-word - ' + prefix + '-language', exact: true }).click();
    await reference.locator('.meaning-definition').filter({hasText:'作者限定の語義'}).waitFor();
    assert.equal(await reference.locator('.reference-body').count(),0);
    assert.equal(await manuscript.inputValue(), unsaved, 'dictionary lookup must not replace manuscript buffer');
    for (const id of [tip, word]) {
      assert.equal((await anonymous.request.get(base + '/api/public/items/' + id)).status(), 404,
        'author reference must not expose unpublished data to anonymous readers');
    }
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await page.reload();
    await manuscript.waitFor();
    assert.equal(await manuscript.inputValue(), unsaved, 'saved manuscript must survive reload after reference lookup');
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('published tags search across categories without changing ownership or privacy', { timeout: 60_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-cross-category-tags';
    const tag = '共有-' + fixture.prefix.slice(-18); // domain tags are limited to 50 characters
    async function create(kind, parentId, suffix, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, 'series');
    const categoryA = await create('category', series, 'category-A');
    const categoryB = await create('category', series, 'category-B');
    const tagResponse = await author.request.post(base + '/api/admin/series/'+series+'/masters/tags', {
      headers: { Origin: base }, data:{group:'tip',name:tag,order:0},
    });
    assert.equal(tagResponse.status(),201,await tagResponse.text());
    const catalogTag = await tagResponse.json();
    const tipA = await create('tip', categoryA, 'tip-A', { tagIds: JSON.stringify([catalogTag.id]) });
    const tipB = await create('tip', categoryB, 'tip-B', { tagIds: JSON.stringify([catalogTag.id]) });
    for (const id of [series, categoryA, categoryB, tipA, tipB]) await publish(id);

    const page = await anonymous.newPage();
    // Site-wide search finds published Tag labels across the series' Categories;
    // each Category still owns a separate reader page and its Tip list.
    const searchUrl = base + '/search?series=' + series;
    await page.goto(searchUrl);
    // SSR inputs can be visible before Vue has installed their handlers.
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.locator('button.locale-switch:not(:disabled)').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('series'), series);
    assert.equal(await page.locator('#public-search-series').count(), 0);
    await page.locator('#public-search-domain').selectOption('tips');
    await page.locator('.search-filters input[type="search"]').fill(tag);
    const results = page.locator('main .search-result a');
    await page.getByRole('status').filter({ hasText: '：2' }).waitFor();
    assert.deepEqual((await results.allInnerTexts()).sort(),
      [prefix + '-tip-A', prefix + '-tip-B'].sort(), 'tag search spans categories');
    for (const [category, own, other] of [
      [categoryA, 'tip-A', 'tip-B'], [categoryB, 'tip-B', 'tip-A'],
    ]) {
      await page.goto(base + '/series/' + series + '/settings/' + category);
      const categoryContent = page.locator('#main-content');
      const ownLink = categoryContent.getByRole('link', { name: prefix + '-' + own, exact: true });
      await ownLink.waitFor();
      assert.equal(await ownLink.getAttribute('href'), '/series/' + series + '/settings/' + category + '/' + (category === categoryA ? tipA : tipB));
      assert.equal(await categoryContent.getByRole('link', { name: prefix + '-' + other, exact: true }).count(), 0,
        'category content must not list a Tip owned by another Category; recent updates are independent');
    }

    const hidden = await author.request.post(base + '/api/admin/nodes/' + tipA + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hidden.status(), 200);
    const treeAfterHide = await anonymous.request.get(base + '/api/public/series/' + series + '/tree');
    assert.equal(treeAfterHide.status(), 200);
    const visibleIds = (await treeAfterHide.json()).map(node => node.id);
    assert.ok(!visibleIds.includes(tipA) && visibleIds.includes(tipB), 'server tree must reflect visibility before the next search');
    await page.goto(searchUrl);
    // SSR inputs can be visible before Vue has installed their handlers.
    await page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__));
    await page.locator('button.locale-switch:not(:disabled)').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('series'), series);
    assert.equal(await page.locator('#public-search-series').count(), 0);
    await page.locator('#public-search-domain').selectOption('tips');
    await page.locator('.search-filters input[type="search"]').fill(tag);
    await page.getByRole('status').filter({ hasText: '：1' }).waitFor();
    assert.equal(await page.locator('main .search-result a').filter({hasText:prefix + '-tip-A'}).count(), 0);
    assert.equal(await page.locator('main .search-result a').filter({hasText:prefix + '-tip-B'}).count(), 1);
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + tipA)).status(), 404);
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + tipB)).status(), 200);
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-37/38: new word defaults public but supports private creation without reader exposure', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-word-initial-visibility';
    async function create(kind, parentId, title) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, prefix + '-series');
    const language = await create('language', series, prefix + '-language');
    await publish(series);
    await publish(language);

    const page = await author.newPage();
    await page.goto(base + '/admin/series/' + series + '/create/word/' + language);
    await page.locator('form.create-form').waitFor();
    const initialVisibility = page.getByRole('checkbox', { name: '新規単語を公開設定で作成' });
    assert.equal(await initialVisibility.isChecked(), true, 'new word should default to public');
    await page.getByText('公開するまでは読者に表示されません。').waitFor();
    await initialVisibility.uncheck();
    await page.getByRole('textbox', { name: '綴り', exact: true }).fill(prefix + '-private');
    await page.getByRole('button', { name: '作成', exact: true }).click();
    await page.getByRole('heading', { name: prefix + '-private'+'を編集' }).waitFor();

    let nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    const privateWord = nodes.find(node => node.kind === 'word' && node.draft.title === prefix + '-private');
    assert.ok(privateWord?.id);
    assert.equal(privateWord.isPublic, false);
    assert.equal(privateWord.published, null);
    assert.equal((await reader.request.get(base + '/api/public/items/' + privateWord.id)).status(), 404);

    const publication = page.locator('.publication-editor');
    const date = publication.locator('input[type="text"]');
    const mainAction = async name => {
      const primary = publication.locator('.publication-actions .action-primary');
      assert.deepEqual(await primary.allTextContents(), [name]);
      assert.ok(await primary.isVisible());
      assert.notEqual(await primary.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    };
    for (const width of [390, 1366]) {
      await page.setViewportSize({width, height: 844});
      assert.equal(await date.inputValue(), '');
      await mainAction('非公開のまま原稿を反映');
    }
    await publishFromEditor(page);
    nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.equal(nodes.find(node => node.id === privateWord.id).isPublic, false,
      'publishing the snapshot must not override an explicitly private word');
    assert.equal((await reader.request.get(base + '/api/public/items/' + privateWord.id)).status(), 404);
    for (const width of [390, 1366]) {
      await page.setViewportSize({width, height: 844});
      await mainAction('今すぐ公開');
      await date.fill('2099-01-01 12:00:00');
      await mainAction('公開予約');
      await date.fill('2001-01-01 12:00:00');
      await mainAction('今すぐ公開');
      await date.fill('');
      await mainAction('今すぐ公開');
    }
    await setEditorVisibility(page, true);
    assert.equal((await reader.request.get(base + '/api/public/items/' + privateWord.id)).status(), 200);

    await page.goto(base + '/admin/series/' + series + '/create/word/' + language);
    await page.locator('form.create-form').waitFor();
    assert.equal(await page.getByRole('checkbox', { name: '新規単語を公開設定で作成' }).isChecked(), true,
      'new creation form must reset to the public default');
    await page.getByRole('textbox', { name: '綴り', exact: true }).fill(prefix + '-default');
    await page.getByRole('button', { name: '作成', exact: true }).click();
    await page.getByRole('heading', { name: prefix + '-default'+'を編集' }).waitFor();
    nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    const defaultWord = nodes.find(node => node.kind === 'word' && node.draft.title === prefix + '-default');
    assert.equal(defaultWord?.isPublic, true);
    assert.equal(defaultWord.published, null);
    assert.equal((await reader.request.get(base + '/api/public/items/' + defaultWord.id)).status(), 404);
    await page.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-01: author creates series, volume, part and chapter through canonical routes and reloads draft', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const page = await author.newPage();
    await page.goto(base + '/admin/series');
    const prefix = fixture.prefix + '-ui-hierarchy';
    const seriesTitle = prefix + '-series';
    await page.getByRole('link', { name: '新規シリーズ' }).click();
    await page.getByRole('textbox', { name: 'シリーズ名', exact: true }).fill(seriesTitle);
    await page.getByRole('button', { name: '作成', exact: true }).click();
    await page.getByRole('heading', { name: seriesTitle+'を編集' }).waitFor();

    const children = [
      { kind: 'volume', label: '編', title: prefix + '-volume' },
      { kind: 'part', label: '部', title: prefix + '-part' },
      { kind: 'chapter', label: '章', title: prefix + '-chapter' },
    ];
    const createdSeriesId = (await (await author.request.get(base + '/api/admin/nodes')).json()).find(n=>n.kind==='series'&&n.draft.title===seriesTitle).id;
    let createParent = createdSeriesId;
    for (const child of children) {
      await page.goto(base + '/admin/series/' + createdSeriesId + '/create/' + child.kind + '/' + createParent);
      await page.locator('form.create-form').waitFor();
      assert.equal(await page.locator('.page-title h1').innerText(),child.label+'を追加');
      assert.equal(await page.locator('form.create-form').getByRole('combobox', { name: '種類',exact:true }).count(),0);
      assert.equal(await page.locator('main').getByRole('combobox',{name:'種類',exact:true}).evaluateAll(
        controls=>controls.every(el=>el.closest('.author-reference')!==null)),true,'only the reference filter has a type selector');
      await page.getByRole('textbox', { name: {volume:'編の題名',part:'部の題名',chapter:'章の題名'}[child.kind], exact: true }).fill(child.title);
      await page.getByRole('button', { name: '作成', exact: true }).click();
      await page.getByRole('heading', { name: child.title + 'を編集' }).waitFor();
      createParent = (await (await author.request.get(base + '/api/admin/nodes')).json()).find(n=>n.kind===child.kind&&n.parentId===createParent&&n.draft.title===child.title).id;
    }

    const chapterBody = '階層UIから保存した章本文。\n改行を含む日本語の原稿。';
    await page.getByRole('textbox', { name: '本文', exact: true }).fill(chapterBody);
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();

    const response = await author.request.get(base + '/api/admin/nodes');
    assert.equal(response.status(), 200);
    const nodes = await response.json();
    const series = nodes.find(node => node.kind === 'series' && node.draft.title === seriesTitle);
    assert.ok(series?.id);
    let parentId = series.id;
    for (const child of children) {
      const node = nodes.find(item => item.kind === child.kind && item.draft.title === child.title);
      assert.ok(node?.id, 'missing UI-created ' + child.kind);
      assert.equal(node.parentId, parentId, 'incorrect parent for ' + child.kind);
      assert.equal(node.published, null, 'draft creation must not publish ' + child.kind);
      parentId = node.id;
    }
    const chapter = nodes.find(node => node.id === parentId);
    assert.equal(chapter.draft.body, chapterBody);
    await page.goto(await adminEditorUrl(page, base, chapter.id));
    await page.getByRole('heading', { name: children[2].title+'を編集' }).waitFor();
    assert.equal(await page.getByRole('textbox', { name: '本文', exact: true }).inputValue(), chapterBody);
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-02: author reorders sibling volumes and renames one without changing identity', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-ui-order';
    async function create(kind, parentId, title) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, prefix + '-series');
    const firstTitle = prefix + '-volume-A';
    const secondTitle = prefix + '-volume-B';
    const first = await create('volume', series, firstTitle);
    const second = await create('volume', series, secondTitle);
    const page = await author.newPage();
    await page.goto(base + '/admin/series/'+series+'/stories/volumes');
    await selectSiblings(page,series);
    await page.getByRole('button', { name: firstTitle + 'を下へ移動' }).waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(), [firstTitle, secondTitle]);
    await page.getByRole('button', { name: firstTitle + 'を下へ移動' }).click();
    await orderApply(page).waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(), [secondTitle, firstTitle]);
    await page.getByRole('button', { name: '表示順を反映' }).click();
    await respondToAppDialog(page, true);
    await page.getByRole('status').filter({hasText:'順序を反映しました。'}).waitFor();

    let nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    let firstNode = nodes.find(node => node.id === first);
    let secondNode = nodes.find(node => node.id === second);
    assert.equal(firstNode.order, 1);
    assert.equal(secondNode.order, 0);
    assert.equal(firstNode.parentId, series);
    assert.equal(secondNode.parentId, series);
    await page.reload();
    await selectSiblings(page,series);
    await page.getByRole('button', { name: secondTitle + 'を下へ移動' }).waitFor();
    assert.deepEqual(await orderTitles(page).allInnerTexts(), [secondTitle, firstTitle]);

    await page.goto(await adminEditorUrl(page, base, first));
    await page.getByRole('textbox', { name: '編の題名', exact: true }).fill(prefix + '-volume-A-renamed');
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await page.reload();
    assert.equal(await page.getByRole('textbox', { name: '編の題名', exact: true }).inputValue(),
      prefix + '-volume-A-renamed');
    nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    firstNode = nodes.find(node => node.id === first);
    secondNode = nodes.find(node => node.id === second);
    assert.equal(firstNode.draft.title, prefix + '-volume-A-renamed');
    assert.equal(secondNode.draft.title, secondTitle);
    assert.equal(firstNode.order, 1);
    assert.equal(secondNode.order, 0);
    assert.equal(firstNode.parentId, series);
    assert.equal(secondNode.parentId, series);
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-11: interrupted draft save retains unsaved input and succeeds after retry', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const title = fixture.prefix + '-network-retry';
    const createResponse = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind: 'series', parentId: null,
        content: { title, body: 'original saved draft', details: {} } },
    });
    assert.equal(createResponse.status(), 201, await createResponse.text());
    const id = (await createResponse.json()).id;
    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, id));
    const editor = page.getByRole('textbox', { name: '概要', exact: true });
    const unsaved = '通信断の間も保持すべき原稿。\n再試行後に永続化する。';
    await editor.fill(unsaved);
    const path = '**/api/admin/nodes/' + id;
    let interrupted = false;
    await page.route(path, async route => {
      if (!interrupted && route.request().method() === 'PATCH') {
        interrupted = true;
        await route.abort('failed');
      } else {
        await route.continue();
      }
    });
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByRole('alert').getByText('操作結果を確認できませんでした。最新の状態を確認してください。').waitFor();
    assert.equal(interrupted, true);
    assert.equal(await editor.inputValue(), unsaved, 'network failure must retain the unsaved buffer');
    let nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.equal(nodes.find(node => node.id === id).draft.body, 'original saved draft');

    await page.unroute(path);
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.equal(nodes.find(node => node.id === id).draft.body, unsaved);
    assert.equal(nodes.find(node => node.id === id).published, null);
    await page.reload();
    assert.equal(await page.getByRole('textbox', { name: '概要', exact: true }).inputValue(), unsaved);
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-55: anonymous recent listing links published chapter and removes it after hiding', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-recent-privacy';
    async function create(kind, parentId, title, body = '') {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body, details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function recent() {
      const response = await reader.request.get(base + '/api/public/recent');
      assert.equal(response.status(), 200);
      return response.json();
    }
    const series = await create('series', null, prefix + '-series');
    const volume = await create('volume', series, prefix + '-volume');
    const part = await create('part', volume, prefix + '-part');
    const chapterTitle = prefix + '-chapter';
    const chapter = await create('chapter', part, chapterTitle, '新着から開ける公開章本文');
    assert.ok(!(await recent()).some(item => item.id === chapter),
      'unpublished draft must not appear in recent list');
    for (const id of [series, volume, part, chapter]) await publish(id);

    const items = await recent();
    assert.ok(items.some(item => item.id === chapter && item.content.title === chapterTitle));
    const page = await reader.newPage();
    await page.goto(base + '/');
    const link = page.locator('#main-content').getByRole('link', { name: chapterTitle, exact: true });
    await link.waitFor();
    assert.equal(await link.getAttribute('href'), '/jump/' + chapter);
    await link.click();
    await page.locator('.rich-body').getByText('新着から開ける公開章本文').waitFor();

    const hide = await author.request.post(base + '/api/admin/nodes/' + chapter + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hide.status(), 200, await hide.text());
    assert.ok(!(await recent()).some(item => item.id === chapter),
      'hidden chapter must not appear in anonymous recent API');
    assert.equal((await reader.request.get(base + '/api/public/items/' + chapter)).status(), 404);
    await page.goto(base + '/');
    assert.equal(await page.locator('#main-content').getByRole('link', { name: chapterTitle, exact: true }).count(), 0,
      'hidden chapter must not appear in recent home links');
    await page.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-24/27: two same-named story hierarchies remain isolated when one series is hidden', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-cross-series-story';
    async function create(kind, parentId, title, body = '') {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body, details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function createStory(suffix) {
      const series = await create('series', null, prefix + '-series-' + suffix);
      const volume = await create('volume', series, prefix + '-same-volume');
      const part = await create('part', volume, prefix + '-same-part');
      const chapter = await create('chapter', part, prefix + '-same-chapter', prefix + '-body-' + suffix);
      for (const id of [series, volume, part, chapter]) await publish(id);
      return { series, volume, part, chapter };
    }
    const a = await createStory('A');
    const b = await createStory('B');
    assert.notEqual(a.chapter, b.chapter);
    const treeAResponse = await reader.request.get(base + '/api/public/series/' + a.series + '/tree');
    const treeBResponse = await reader.request.get(base + '/api/public/series/' + b.series + '/tree');
    assert.equal(treeAResponse.status(), 200);
    assert.equal(treeBResponse.status(), 200);
    const treeA = await treeAResponse.json();
    const treeB = await treeBResponse.json();
    assert.ok(treeA.some(node => node.id === a.chapter && node.content.body === prefix + '-body-A'));
    assert.ok(treeB.some(node => node.id === b.chapter && node.content.body === prefix + '-body-B'));
    assert.ok(!treeA.some(node => node.id === b.chapter));
    assert.ok(!treeB.some(node => node.id === a.chapter));

    const page = await reader.newPage();
    await page.goto(base + '/series/' + a.series + '/stories/' + a.volume + '/parts/' + a.part + '/chapters/' + a.chapter);
    const body = await page.locator('.rich-body').innerText();
    assert.ok(body.includes(prefix + '-body-A'));
    assert.ok(!body.includes(prefix + '-body-B'));

    const hide = await author.request.post(base + '/api/admin/nodes/' + b.series + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hide.status(), 200, await hide.text());
    assert.equal((await reader.request.get(base + '/api/public/series/' + b.series + '/tree')).status(), 404);
    assert.equal((await reader.request.get(base + '/api/public/items/' + b.chapter)).status(), 404);
    assert.equal((await reader.request.get(base + '/api/public/items/' + a.chapter)).status(), 200);
    await page.close();
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-47: category editing works but nested categories are blocked in UI and API', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-category-boundary';
    const createSeries = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind: 'series', parentId: null,
        content: { title: prefix + '-series', body: '', details: {} } },
    });
    assert.equal(createSeries.status(), 201, await createSeries.text());
    const series = (await createSeries.json()).id;
    const page = await author.newPage();
    await page.goto(base + '/admin/series/' + series + '/create/category/' + series);
    await page.locator('form.create-form').waitFor();
    assert.equal(await page.locator('.page-title h1').innerText(),'カテゴリを追加');
    const categoryTitle = prefix + '-category';
    await page.getByRole('textbox', { name: 'カテゴリ名', exact: true }).fill(categoryTitle);
    await page.getByRole('button', { name: '作成', exact: true }).click();
    await page.getByRole('heading', { name: categoryTitle+'を編集' }).waitFor();
    const nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    const category = nodes.find(node => node.kind === 'category' && node.draft.title === categoryTitle);
    assert.ok(category?.id);
    assert.equal(category.parentId, series);

    await page.goto(base + '/admin/series/' + series + '/create/category/' + category.id);
    await page.getByText(/正しくありません/).first().waitFor();
    assert.equal(await page.locator('form.create-form').count(),0,'nested categories must not be admitted');
    await page.goto(base + '/admin/series/' + series + '/settings/categories/' + category.id + '/edit');

    const revisedTitle = categoryTitle + '-改訂';
    await page.getByRole('textbox', { name: 'カテゴリ名', exact: true }).fill(revisedTitle);
    assert.equal(await page.getByRole('textbox', { name: '本文', exact: true }).count(), 0);
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();

    const nested = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind: 'category', parentId: category.id,
        content: { title: prefix + '-invalid-nested', body: '', details: {} } },
    });
    assert.equal(nested.status(), 400);
    const after = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.ok(!after.some(node => node.draft.title === prefix + '-invalid-nested'));
    await page.goto(await adminEditorUrl(page, base, category.id));
    await page.getByRole('heading', { name: revisedTitle+'を編集' }).waitFor();
    assert.equal(await page.getByRole('textbox', { name: 'カテゴリ名', exact: true }).inputValue(), revisedTitle);
    assert.equal(Object.hasOwn(after.find(node => node.id === category.id).draft,'body'), false);
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-25: settings, dictionary and timeline remain isolated across two published series', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-multi-domain';
    async function create(kind, parentId, title, details = {}) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body: '', details } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    async function createDomainSeries(suffix) {
      const series = await create('series', null, prefix + '-series-' + suffix);
      const category = await create('category', series, prefix + '-same-category', { presets: '[]' });
      const tip = await create('tip', category, prefix + '-same-tip');
      const language = await create('language', series, prefix + '-same-language');
      const word = await create('word', language, prefix + '-same-word', { meanings: '[]' });
      const periodization = await create('periodization', series, prefix + '-same-period');
      const event = await create('event', periodization, prefix + '-same-event');
      for (const id of [series, category, tip, language, word, periodization, event]) await publish(id);
      return { series, category, tip, language, word, periodization, event };
    }
    async function tree(id) {
      const response = await reader.request.get(base + '/api/public/series/' + id + '/tree');
      assert.equal(response.status(), 200, await response.text());
      return response.json();
    }
    const a = await createDomainSeries('A');
    const b = await createDomainSeries('B');
    const aIds = new Set(Object.values(a));
    const bIds = new Set(Object.values(b));
    const treeA = await tree(a.series);
    const treeB = await tree(b.series);
    for (const id of aIds) assert.ok(treeA.some(node => node.id === id), 'A missing ' + id);
    for (const id of bIds) assert.ok(treeB.some(node => node.id === id), 'B missing ' + id);
    assert.ok(!treeA.some(node => bIds.has(node.id)), 'series A must not contain B');
    assert.ok(!treeB.some(node => aIds.has(node.id)), 'series B must not contain A');

    const hide = await author.request.post(base + '/api/admin/nodes/' + b.category + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hide.status(), 200, await hide.text());
    const afterB = await tree(b.series);
    assert.ok(!afterB.some(node => node.id === b.category || node.id === b.tip),
      'hidden B category must hide its Tip');
    for (const id of [b.language, b.word, b.periodization, b.event]) {
      assert.ok(afterB.some(node => node.id === id), 'unrelated B domain must remain visible: ' + id);
    }
    const afterA = await tree(a.series);
    for (const id of aIds) assert.ok(afterA.some(node => node.id === id), 'A changed when B was hidden');
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-56: shared author navigation works while anonymous editor and API writes stay guarded', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const title = fixture.prefix + '-author-nav-series';
    const create = await author.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind: 'series', parentId: null, content: { title, body: '', details: {} } },
    });
    assert.equal(create.status(), 201, await create.text());
    const series = (await create.json()).id;
    const publish = await author.request.post(base + '/api/admin/nodes/' + series + '/publish', {
      headers: { Origin: base }, data: { expectedRevision: 1 },
    });
    assert.equal(publish.status(), 200, await publish.text());

    const page = await author.newPage();
    for (const route of [
      '/', '/series/' + series + '/stories', '/series/' + series,
      '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter + '?series=' + fixture.seriesA,
      '/series/' + fixture.seriesA + '/settings',
      '/series/' + fixture.seriesA + '/dictionaries',
      '/series/' + fixture.seriesA + '/timeline',
    ]) {
      await page.goto(base + route);
      await page.locator('.site-header').getByRole('link', { name: '管理ホーム' }).click();
      await page.getByRole('heading', { name: '管理ホーム' }).waitFor();
      await page.getByRole('link', { name: 'マスタメンテ' }).waitFor();
    }

    // Item-specific author navigation must select the exact published chapter.
    await page.goto(base + '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter);
    const editLink = page.getByRole('link', { name: 'この項目を編集' });
    await editLink.waitFor();
    await editLink.click();
    await page.waitForURL(url => url.pathname === '/admin/series/' + fixture.seriesA + '/stories/chapters/' + fixture.chapter + '/edit');
    await page.getByRole('textbox', { name: '本文', exact: true }).waitFor();

    // The series detail page must also link directly to the exact series editor.
    await page.goto(base + '/series/' + series);
    await page.getByRole('link', { name: 'この項目を編集' }).click();
    await page.waitForURL(url => url.pathname === '/admin/series/' + series + '/edit');
    await page.locator('.page-title').getByRole('heading', { name: title+'を編集', exact: true }).waitFor();

    const readerPage = await anonymous.newPage();
    await readerPage.goto(base + '/series/' + fixture.seriesA + '/stories/' + fixture.volume + '/parts/' + fixture.part + '/chapters/' + fixture.chapter);
    await readerPage.locator('.author-edit-link').waitFor({ state: 'hidden' });
    assert.equal(await readerPage.getByRole('link', { name: 'この項目を編集' }).count(), 0);
    await readerPage.goto(base + '/series/' + series);
    assert.equal(await readerPage.getByRole('link', { name: 'この項目を編集' }).count(), 0,
      'anonymous series reader must not see an author edit control');
    await readerPage.goto(base + '/admin/series/create');
    await readerPage.getByText('編集するには、許可された作者のDiscordアカウントで認証してください。').waitFor();
    assert.equal(await readerPage.locator('form.create-form').count(), 0);
    const unauthorized = await anonymous.request.post(base + '/api/admin/nodes', {
      headers: { Origin: base },
      data: { kind: 'series', parentId: null,
        content: { title: title + '-unauthorized', body: '', details: {} } },
    });
    assert.equal(unauthorized.status(), 401);
    const nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.ok(!nodes.some(node => node.draft.title === title + '-unauthorized'));
    await readerPage.close();
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('AC-34: hiding and reshowing a published chapter preserves its public snapshot', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext();
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const reader = await browser.newContext();
    const prefix = fixture.prefix + '-chapter-hide-reshow';
    async function create(kind, parentId, title, body = '') {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title, body, details: {} } },
      });
      assert.equal(response.status(), 201, await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, await response.text());
    }
    const series = await create('series', null, prefix + '-series');
    const volume = await create('volume', series, prefix + '-volume');
    const part = await create('part', volume, prefix + '-part');
    const chapter = await create('chapter', part, prefix + '-chapter', '公開版として保持する章本文');
    for (const id of [series, volume, part, chapter]) await publish(id);
    let publicResponse = await reader.request.get(base + '/api/public/items/' + chapter);
    assert.equal(publicResponse.status(), 200);
    assert.equal((await publicResponse.json()).content.body, '公開版として保持する章本文');

    const hide = await author.request.post(base + '/api/admin/nodes/' + chapter + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hide.status(), 200, await hide.text());
    assert.equal((await reader.request.get(base + '/api/public/items/' + chapter)).status(), 404);
    const tree = await (await reader.request.get(base + '/api/public/series/' + series + '/tree')).json();
    assert.ok(!tree.some(node => node.id === chapter));
    const hiddenNode = (await (await author.request.get(base + '/api/admin/nodes')).json())
      .find(node => node.id === chapter);
    assert.equal(hiddenNode.isPublic, false);
    assert.equal(hiddenNode.published.value.body, '公開版として保持する章本文');

    const show = await author.request.post(base + '/api/admin/nodes/' + chapter + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 3, isPublic: true, publicSince: null },
    });
    assert.equal(show.status(), 200, await show.text());
    publicResponse = await reader.request.get(base + '/api/public/items/' + chapter);
    assert.equal(publicResponse.status(), 200);
    assert.equal((await publicResponse.json()).content.body, '公開版として保持する章本文');
    await reader.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('related Tip projection respects a hidden category ancestor and restores on republish', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-related-ancestor';
    async function create(kind, parentId, suffix) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: suffix, details: {} } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function publish(id, revision = 1) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: revision },
      });
      assert.equal(response.status(), 200, 'publish ' + id + ': ' + await response.text());
    }
    const series = await create('series', null, 'series');
    const sourceCategory = await create('category', series, 'source-category');
    const targetCategory = await create('category', series, 'target-category');
    const source = await create('tip', sourceCategory, 'source-tip');
    const target = await create('tip', targetCategory, 'target-tip');
    for (const id of [series, sourceCategory, targetCategory, target]) await publish(id);

    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, source));
    const links = page.locator('.tip-links-editor');
    await chooseCandidate(links.locator('.related-add'),target);
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await publishFromEditor(page);

    async function relatedIds() {
      const response = await anonymous.request.get(base + '/api/public/items/' + source);
      assert.equal(response.status(), 200, 'source Tip must remain public');
      const content = (await response.json()).content;
      assert.equal(content.body, 'source-tip', 'source published body must remain unchanged');
      return JSON.parse(content.details.relatedTips).map(item => item.id);
    }
    assert.deepEqual(await relatedIds(), [target], 'public cross-category related Tip must be visible');

    const hide = await author.request.post(base + '/api/admin/nodes/' + targetCategory + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 2, isPublic: false, publicSince: null },
    });
    assert.equal(hide.status(), 200, 'hide target category: ' + await hide.text());
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + target)).status(), 404,
      'target Tip must be hidden by its category ancestor');
    assert.deepEqual(await relatedIds(), [],
      'source must not leak a related Tip whose category ancestor is hidden');

    const nodesResponse = await author.request.get(base + '/api/admin/nodes');
    assert.equal(nodesResponse.status(), 200);
    const nodes = await nodesResponse.json();
    const authorSource = nodes.find(node => node.id === source);
    const authorTarget = nodes.find(node => node.id === target);
    assert.deepEqual(JSON.parse(authorSource.draft.details.relatedTipIds), [target],
      'author relationship must survive an ancestor visibility change');
    assert.equal(authorTarget.isPublic, true, 'target stored visibility must not be overwritten');

    const show = await author.request.post(base + '/api/admin/nodes/' + targetCategory + '/visibility', {
      headers: { Origin: base },
      data: { expectedRevision: 3, isPublic: true, publicSince: null },
    });
    assert.equal(show.status(), 200, 'republish target category: ' + await show.text());
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + target)).status(), 200);
    assert.deepEqual(await relatedIds(), [target],
      'republishing an ancestor should restore the related link without rewriting the source');
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('AC-02: part ordering and part/chapter renames preserve identity and ancestry', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const prefix = fixture.prefix + '-part-order';
    async function create(kind, parentId, suffix) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: suffix, details: {} } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    const series = await create('series', null, 'series');
    const volume = await create('volume', series, 'volume');
    const first = await create('part', volume, 'part-A');
    const second = await create('part', volume, 'part-B');
    const chapter = await create('chapter', first, 'chapter');
    const page = await author.newPage();
    await page.goto(base + '/admin/series/'+series+'/stories/parts');
    await selectSiblings(page,volume);
    const list = orderTitles(page);
    await page.getByRole('button', { name: prefix + '-part-Aを下へ移動' }).waitFor();
    assert.deepEqual(await list.allInnerTexts(), [prefix + '-part-A', prefix + '-part-B']);
    await page.getByRole('button', { name: prefix + '-part-Aを下へ移動' }).click();
    await page.getByRole('button', { name: '表示順を反映' }).click();
    await respondToAppDialog(page, true);
    await page.getByRole('status').filter({hasText:'順序を反映しました。'}).waitFor();
    await page.reload();
    await selectSiblings(page,volume);
    await page.getByRole('button', { name: prefix + '-part-Bを下へ移動' }).waitFor();
    assert.deepEqual(await list.allInnerTexts(), [prefix + '-part-B', prefix + '-part-A']);

    await page.goto(await adminEditorUrl(page, base, first));
    await page.getByRole('textbox', { name: '部の題名', exact: true }).fill(prefix + '-part-A-renamed');
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await page.reload();
    assert.equal(await page.getByRole('textbox', { name: '部の題名', exact: true }).inputValue(),
      prefix + '-part-A-renamed');

    await page.goto(await adminEditorUrl(page, base, chapter));
    await page.getByRole('textbox', { name: '章の題名', exact: true }).fill(prefix + '-chapter-renamed');
    await page.getByRole('button', { name: '下書きを保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor();
    await page.reload();
    assert.equal(await page.getByRole('textbox', { name: '章の題名', exact: true }).inputValue(),
      prefix + '-chapter-renamed');

    const response = await author.request.get(base + '/api/admin/nodes');
    assert.equal(response.status(), 200);
    const nodes = await response.json();
    const a = nodes.find(node => node.id === first);
    const b = nodes.find(node => node.id === second);
    const c = nodes.find(node => node.id === chapter);
    assert.equal(a?.order, 1);
    assert.equal(b?.order, 0);
    assert.equal(a?.parentId, volume);
    assert.equal(b?.parentId, volume);
    assert.equal(a?.draft.title, prefix + '-part-A-renamed');
    assert.equal(b?.draft.title, prefix + '-part-B');
    assert.equal(c?.parentId, first);
    assert.equal(c?.draft.title, prefix + '-chapter-renamed');
    assert.equal(c?.draft.body, 'chapter');
    await page.close();
    await author.close();
  } finally {
    await browser.close();
  }
});


test('AC-06: related Tip reorder and removal affect readers only after explicit publication', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await author.addCookies([{
      name: 'eternalia_author', value: fixture.authorToken, url: base,
      httpOnly: true, sameSite: 'Lax',
    }]);
    const anonymous = await browser.newContext();
    const prefix = fixture.prefix + '-related-order';
    async function create(kind, parentId, suffix) {
      const response = await author.request.post(base + '/api/admin/nodes', {
        headers: { Origin: base },
        data: { kind, parentId, content: { title: prefix + '-' + suffix, body: suffix, details: {} } },
      });
      assert.equal(response.status(), 201, 'create ' + kind + ': ' + await response.text());
      return (await response.json()).id;
    }
    async function publish(id) {
      const response = await author.request.post(base + '/api/admin/nodes/' + id + '/publish', {
        headers: { Origin: base }, data: { expectedRevision: 1 },
      });
      assert.equal(response.status(), 200, 'publish ' + id + ': ' + await response.text());
    }
    const series = await create('series', null, 'series');
    const category = await create('category', series, 'category');
    const source = await create('tip', category, 'source');
    const targetA = await create('tip', category, 'target-A');
    const targetB = await create('tip', category, 'target-B');
    for (const id of [series, category, targetA, targetB]) await publish(id);

    const page = await author.newPage();
    await page.goto(await adminEditorUrl(page, base, source));
    const links = page.locator('.tip-links-editor');
    for (const target of [targetA, targetB]) {
      await chooseCandidate(links.locator('.related-add'),target);
    }
    const titles = links.locator('.related-list li .related-label > span');
    assert.deepEqual(await titles.allInnerTexts(), [prefix + '-target-A', prefix + '-target-B']);
    await links.getByRole('button', { name: prefix + '-target-Bを上へ' }).click();
    assert.deepEqual(await titles.allInnerTexts(), [prefix + '-target-B', prefix + '-target-A']);

    async function saveDraft() {
      const saved = page.waitForResponse(response =>
        response.url().includes('/api/admin/nodes/' + source) &&
        response.request().method() === 'PATCH');
      await page.getByRole('button', { name: '下書きを保存' }).click();
      assert.equal((await saved).status(), 200);
    }
    async function publishDraft() {
      await publishFromEditor(page);
    }
    async function publicRelated() {
      const response = await anonymous.request.get(base + '/api/public/items/' + source);
      assert.equal(response.status(), 200);
      return JSON.parse((await response.json()).content.details.relatedTips).map(item => item.id);
    }
    await saveDraft();
    assert.equal((await anonymous.request.get(base + '/api/public/items/' + source)).status(), 404,
      'saving the first draft must not publish the source');
    await publishDraft();
    assert.deepEqual(await publicRelated(), [targetB, targetA]);

    await links.getByRole('button', { name: prefix + '-target-Aとの関連を解除' }).click();
    assert.deepEqual(await titles.allInnerTexts(), [prefix + '-target-B']);
    await saveDraft();
    assert.deepEqual(await publicRelated(), [targetB, targetA],
      'saving a changed relation list must not alter the old public snapshot');
    await publishDraft();
    assert.deepEqual(await publicRelated(), [targetB],
      'explicit publication must update the related-link projection');
    const nodes = await (await author.request.get(base + '/api/admin/nodes')).json();
    assert.deepEqual(JSON.parse(nodes.find(node => node.id === source).draft.details.relatedTipIds), [targetB]);
    await page.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});

test('common master catalog UI preserves stable IDs, revision conflicts and referenced tag protections', { timeout: 90000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'), 'loopback acceptance URL required');
  const browser = await chromium.launch({ headless: true });
  try {
    const author = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const anonymous = await browser.newContext();
    const outsider = await browser.newContext();
    for (const [context, token] of [[author, fixture.authorToken], [outsider, fixture.outsiderToken]]) {
      await context.addCookies([{ name: 'eternalia_author', value: token, url: base, httpOnly: true, sameSite: 'Lax' }]);
    }
    const page = await author.newPage();
    const scope = 'browser-master-' + randomUUID();
    const headers = { Origin: base };
    for (const type of ['tags', 'classifications']) {
      const isTag = type === 'tags';
      const masterPath=(isTag?'/admin/series/'+fixture.seriesA+'/masters/':'/admin/masters/')+type;
      const api = base + '/api'+masterPath;
      const field = isTag ? 'group' : 'kind';
      const initial = { [field]: isTag?'memo':scope, name: '初期名称', order: 2, ...(!isTag ? { value: 'initial' } : {}) };
      // The author-only endpoint deliberately returns 401 for both missing and
      // authenticated non-author sessions; assert denial without exposing roles.
      for (const [context, status] of [[anonymous, 401], [outsider, 401]]) {
        assert.equal((await context.request.get(api)).status(), status);
        assert.equal((await context.request.post(api, { headers, data: initial })).status(), status);
        const denied = await context.newPage();
        await denied.goto(base + masterPath);
        // Canonical /admin routes redirect unauthorized sessions to login
        // before the catalog can render. Direct API refusal is checked above.
        await denied.waitForURL(url => url.pathname === '/login');
        await denied.locator('main a[href="/api/auth/discord"]').waitFor();
        assert.equal(await denied.locator('.master-table').count(), 0);
        await denied.close();
      }
      await page.goto(base + masterPath);
      const table = page.locator('.master-table');
      await table.waitFor();
      await page.getByRole('button',{name:/新規入力$/}).click();
      const newRow = table.locator('tbody tr').filter({has:page.getByLabel('新規名称',{exact:true})});
      if(isTag)await newRow.getByLabel('新規タグ用途').selectOption('memo');
      else await newRow.getByLabel('新規区分種別').fill(scope);
      await newRow.getByLabel('新規名称', { exact: true }).fill(initial.name);
      await newRow.getByLabel('新規表示順', { exact: true }).fill('2');
      if (!isTag) await newRow.getByLabel('新規区分値', { exact: true }).fill(initial.value);
      const createResponse = page.waitForResponse(r => r.url() === api && r.request().method() === 'POST');
      await newRow.getByRole('button', { name: '保存', exact: true }).click();
      const createdResponse = await createResponse;
      assert.equal(createdResponse.status(), 201);
      const created = await createdResponse.json();
      assert.match(created.id, /^[0-9a-f-]{36}$/);
      assert.equal(created.revision, 1);
      const row = async () => {
        const item=table.locator('tr[data-master="'+created.id+'"]');
        const button=item.locator('.master-toggle');await button.waitFor();
        if(await button.getAttribute('aria-expanded')==='false')await button.click();
        return item;
      };
      const read = async () => {
        const response = await author.request.get(api);
        assert.equal(response.status(), 200);
        return (await response.json()).find(item => item.id === created.id);
      };
      let currentRow = await row();
      await currentRow.getByLabel('名称', { exact: true }).fill('更新名称');
      await currentRow.getByLabel('表示順', { exact: true }).fill('0');
      if (!isTag) await currentRow.getByLabel('値', { exact: true }).fill('updated');
      const saveResponse = page.waitForResponse(r => r.url() === api + '/' + created.id && r.request().method() === 'PATCH');
      await currentRow.getByRole('button', { name:/^.+ - .+ - 保存$/ }).click();
      assert.equal((await saveResponse).status(), 200);
      await page.getByText('更新しました。', { exact: true }).waitFor();
      let saved = await read();
      assert.equal(saved.name, '更新名称');
      assert.equal(saved.order, 0);
      assert.equal(saved.revision, 2);
      if (!isTag) assert.equal(saved.value, 'updated');
      // Reload first to ensure the following stale update really uses revision 2.
      await page.reload();
      currentRow = await row();
      const external = await author.request.patch(api + '/' + created.id, {
        headers, data: { ...saved, order: 4, expectedRevision: saved.revision },
      });
      assert.equal(external.status(), 200);
      saved = await external.json();
      await currentRow.getByLabel('名称', { exact: true }).fill('旧改訂の変更');
      const staleResponse = page.waitForResponse(r => r.url() === api + '/' + created.id && r.request().method() === 'PATCH');
      await currentRow.getByRole('button', { name:/^.+ - .+ - 保存$/ }).click();
      assert.equal((await staleResponse).status(), 409);
      await page.locator('main [role="alert"]').first().waitFor();
      assert.equal(await currentRow.getByLabel('名称', { exact: true }).inputValue(), '旧改訂の変更');
      assert.deepEqual(await read(), saved);
      await page.reload();
      currentRow = await row();
      if (isTag) {
        const memoResponse = await author.request.post(base + ('/api/admin/series/'+fixture.seriesA+'/memos'), {
          headers, data: { title: scope, body: 'private', tags: [created.id] },
        });
        assert.equal(memoResponse.status(), 201);
        const memo = await memoResponse.json();
        await currentRow.getByLabel('名称', { exact: true }).fill('参照中の改名');
        const renameResponse = page.waitForResponse(r => r.url() === api + '/' + created.id && r.request().method() === 'PATCH');
        await currentRow.getByRole('button', { name:/^.+ - .+ - 保存$/ }).click();
        assert.equal((await renameResponse).status(), 409);
        await page.locator('main [role="alert"]').first().waitFor();
        await page.reload();
        currentRow = await row();
        await currentRow.getByRole('button', { name: /削除$/ }).click();
        const blocked = page.waitForResponse(r => r.url() === api + '/' + created.id && r.request().method() === 'DELETE');
        await respondToAppDialog(page, true);
        assert.equal((await blocked).status(), 409);
        const reason = currentRow.getByRole('alert');
        assert.ok((await reason.innerText()).includes(memo.title));
        assert.ok(!(await reason.innerText()).includes(memo.body));
        assert.deepEqual(await read(), saved);
        const detach = await author.request.patch(base + ('/api/admin/series/'+fixture.seriesA+'/memos/') + memo.id, {
          headers, data: { title: memo.title, body: memo.body, tags: [], expectedRevision: memo.revision },
        });
        assert.equal(detach.status(), 200);
      }
      await currentRow.getByRole('button', { name: /削除$/ }).click();
      await respondToAppDialog(page, false);
      assert.deepEqual(await read(), saved);
      await currentRow.getByRole('button', { name: /削除$/ }).click();
      const removeResponse = page.waitForResponse(r => r.url() === api + '/' + created.id && r.request().method() === 'DELETE');
      await respondToAppDialog(page, true);
      assert.equal((await removeResponse).status(), 200);
      await page.getByText('削除しました。', { exact: true }).waitFor();
      assert.equal(await read(), undefined);
    }
    await outsider.close();
    await anonymous.close();
    await author.close();
  } finally {
    await browser.close();
  }
});
