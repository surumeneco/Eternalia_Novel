import { adminEditorUrl } from './admin-editor-url.mjs';
/** Chapter-only WR-07 autosave/recovery against built Nuxt + Nest + disposable PostgreSQL.
 * This uses a seeded synthetic author session, not an external Discord OAuth login.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
const base = process.env.HTTP_BASE_URL;

async function chapterFrom(request) {
  const response = await request.get(base + '/api/admin/nodes');
  assert.equal(response.status(), 200);
  const nodes = await response.json();
  const chapter = nodes.find(node => node.id === fixture.chapter);
  assert.equal(chapter?.kind, 'chapter');
  return chapter;
}

test('AC-11 chapter autosave, offline recovery, conflict and unpublished snapshot', { timeout: 90_000 }, async () => {
  assert.ok(base?.startsWith('http://127.0.0.1:'));
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    await context.addCookies([{ name:'eternalia_author', value:fixture.authorToken, url:base,
      httpOnly:true, sameSite:'Lax' }]);
    const page = await context.newPage();
    const reader = await browser.newContext();
    const publicBefore = await reader.request.get(base + '/api/public/items/' + fixture.chapter);
    assert.equal(publicBefore.status(), 200);
    const originalPublished = (await publicBefore.json()).content;
    await page.goto(await adminEditorUrl(page, base, fixture.chapter));
    const editor = page.locator('.studio-editor textarea').first();
    await editor.waitFor();
    const first = '自動保存A-' + fixture.prefix;
    await editor.fill(first);
    await page.getByText('自動保存済み').waitFor({ timeout:15_000 });
    const saved = await chapterFrom(context.request);
    assert.equal(saved.draft.pages[0], first);
    assert.deepEqual((await (await reader.request.get(base + '/api/public/items/' + fixture.chapter)).json()).content, originalPublished);

    // A dropped PATCH keeps every character in the tab's private recovery cache.
    await page.route('**/api/admin/nodes/' + fixture.chapter, route => route.abort('failed'));
    const offline = '通信断で残す文字🍀-' + fixture.prefix;
    await editor.fill(offline);
    await page.getByText('自動保存できませんでした。入力は保持されています。再試行してください。').first().waitFor({ timeout:15_000 });
    assert.equal(await editor.inputValue(), offline);
    const cacheBefore = await page.evaluate(id => sessionStorage.getItem('eternalia:chapter-recovery:' + id), fixture.chapter);
    assert.ok(cacheBefore?.includes(offline), 'offline local recovery must contain the full unsaved input');
    await page.unroute('**/api/admin/nodes/' + fixture.chapter);
    page.once('dialog', dialog => dialog.accept());
    await page.reload();
    await page.getByRole('button', { name: '未保存原稿を復元' }).waitFor({timeout:15_000});
    // Editing a second draft while the first is pending must preserve both.
    const alternative='復元保留中の入力-'+fixture.prefix;
    await editor.fill(alternative);
    await page.waitForFunction(value=>Object.keys(sessionStorage).some(key=>
      key.startsWith('eternalia:author-input:') && sessionStorage.getItem(key)?.includes(value)),alternative);
    page.once('dialog',dialog=>dialog.accept());
    await page.reload();
    await page.getByRole('button',{name:'入力を復元',exact:true}).click();
    assert.equal(await editor.inputValue(),alternative);
    await page.getByRole('button',{name:'未保存原稿を復元'}).click();
    const replaceDialog=page.locator('dialog.eternalia-dialog[open]');
    await replaceDialog.waitFor();
    // Hold the decision longer than the normal autosave delay.
    await page.waitForTimeout(1800);
    assert.equal((await chapterFrom(context.request)).draft.pages[0],first);
    await replaceDialog.getByRole('button',{name:/キャンセル|取消/}).first().click();
    await page.getByText('自動保存済み').waitFor({timeout:15_000});
    assert.equal((await chapterFrom(context.request)).draft.pages[0],alternative);
    await page.reload();
    await page.getByRole('button', { name: '未保存原稿を復元' }).click();
    assert.equal(await editor.inputValue(), offline);
    await page.getByText('他の編集元との改訂競合を検知しました。',{exact:false}).first().waitFor();
    assert.equal((await chapterFrom(context.request)).draft.pages[0],alternative);
    await page.getByRole('button',{name:'下書きを保存'}).click();
    await page.locator('dialog.eternalia-dialog[open]').getByRole('button',{name:'上書き保存'}).click();
    await page.getByText('下書きを保存しました。').waitFor({timeout:15_000});
    assert.equal((await chapterFrom(context.request)).draft.pages[0], offline);

    // A separate editor updates the revision first. Our stale PATCH must 409,
    // retain the form, stop autosaving, and never overwrite the other writer.
    const beforeConflict = await chapterFrom(context.request);
    const otherContent = { ...beforeConflict.draft, pages:['別タブの章'], body:'別タブの章' };
    const remote = await context.request.patch(base + '/api/admin/nodes/' + fixture.chapter, {
      data: { expectedRevision: beforeConflict.revision, content: otherContent },
      headers: { Origin: base },
    });
    assert.equal(remote.status(), 200);
    const local = '競合時に失わない原稿-' + fixture.prefix;
    await editor.fill(local);
    await page.getByText('他の編集元との改訂競合を検知しました。', { exact: false }).first().waitFor({timeout:15_000});
    assert.equal(await editor.inputValue(), local);
    assert.equal((await chapterFrom(context.request)).draft.pages[0], '別タブの章');
    const conflictCache = await page.evaluate(id => sessionStorage.getItem('eternalia:chapter-recovery:' + id), fixture.chapter);
    assert.ok(conflictCache?.includes(local));
    await page.getByRole('button', { name:'下書きを保存' }).click();
    const confirmation = page.locator('dialog.eternalia-dialog[open]');
    await confirmation.waitFor();
    assert.ok((await confirmation.innerText()).includes('別タブの章'));
    assert.ok((await confirmation.innerText()).includes(local));
    await confirmation.getByRole('button',{name:'入力を保持して戻る'}).click();
    assert.equal(await editor.inputValue(),local);
    await page.getByRole('button',{name:'最新の下書きを確認'}).click();
    await confirmation.getByRole('button', { name: '上書き保存' }).click();
    await page.getByText('下書きを保存しました。').waitFor({timeout:15_000});
    assert.equal((await chapterFrom(context.request)).draft.pages[0], local);
    assert.deepEqual((await (await reader.request.get(base + '/api/public/items/' + fixture.chapter)).json()).content, originalPublished);
  } finally { await browser.close(); }
});

test('AC-11: recover initial, structured, nested and private input without committing or overwriting newer drafts', {timeout:120000}, async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,author,create,get,request,browser,ready}=await openFixture();
  try {
    const series=await create('series',null,'復元の確認');
    const category=await create('category',series,'カテゴリ');
    const tip=await create('tip',category,'設定');
    const root=base+'/admin/series/'+series;
    const page=await author.newPage();
    page.setDefaultTimeout(9000);
    page.on('dialog',d=>d.accept());
    const writes=[];
    page.on('request',r=>{if(!['HEAD','GET','OPTIONS'].includes(r.method()))writes.push(r.method()+' '+r.url());});
    const restore=page.getByRole('button',{name:'入力を復元',exact:true});
    const visit=async path=>{await page.goto(root+path);await ready(page);};
    const recover=async()=>{await page.reload();await ready(page);await restore.click();};
    const title=page.locator('input[data-field=title]').first();
    await visit('/create/language/'+series);
    await page.getByRole('button',{name:'品詞を追加',exact:true}).first().click();
    const field=page.locator('input[data-field=class-name]').first();
    await field.fill('語義');
    await recover();
    assert.equal(await field.inputValue(),'語義');
    assert.equal(await title.inputValue(),'');
    await title.fill('言語');
    await page.getByRole('button',{name:'品詞を追加',exact:true}).last().click();
    await page.locator('input[data-field=class-name]').last().fill('語義');
    await page.getByRole('button',{name:'作成',exact:true}).click();
    await page.getByText('この言語には同名の品詞があります。',{exact:true}).first().waitFor();
    const edit='/settings/tips/'+tip+'/edit';
    await visit(edit);
    await page.getByRole('button',{name:'設定項目を追加',exact:true}).click();
    const section=page.locator('.section-draft textarea');
    await section.fill('まだ項目名がない本文');
    await recover();
    assert.equal(await section.inputValue(),'まだ項目名がない本文');
    await visit('/memos');
    await page.getByRole('button',{name:'新規メモ'}).click();
    const memo=page.locator('form textarea[data-field=body]');
    await memo.fill('非公開の入力');
    await recover();
    assert.equal(await memo.inputValue(),'非公開の入力');
    await visit('/masters/tags');
    await page.getByRole('button',{name:/新規入力$/}).click();
    const name=page.getByLabel('新規名称',{exact:true});
    await name.fill('作成前のタグ');
    await recover();
    assert.equal(await name.inputValue(),'作成前のタグ');
    await visit('/settings/categories/'+category+'/edit');
    await title.fill('タブ内の変更');
    const row=await get(category);
    await request('PATCH','/api/admin/nodes/'+category,{expectedRevision:row.revision,content:{...row.draft,title:'別タブの変更'}});
    await page.reload();await restore.waitFor();
    await visit('/memos');
    await visit('/settings/categories/'+category+'/edit');
    assert.equal(await title.inputValue(),'別タブの変更');
    await restore.click();
    await page.getByText(/古い入力を編集欄に復元しますか/).waitFor();
    assert.equal(await title.inputValue(),'別タブの変更');
    assert.deepEqual(writes,[]);
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    await dialog.getByRole('button',{name:'復元',exact:true}).click();
    await page.locator('.presets-editor legend button').click();
    const review=page.getByRole('button',{name:'最新の下書きを確認',exact:true});
    await review.click();
    assert.ok((await dialog.innerText()).includes('別タブの変更'));
    assert.equal(await dialog.getByRole('button',{name:'上書き保存'}).count(),0);
    await dialog.getByRole('button',{name:'入力を保持して戻る'}).click();
    assert.equal(await title.inputValue(),'タブ内の変更');
    await page.locator('.preset-item input').fill('手元で追加した項目');
    await review.click();
    assert.ok((await dialog.innerText()).includes('手元で追加した項目'));
    await dialog.getByRole('button',{name:'入力を保持して戻る'}).click();
    assert.deepEqual(writes,[]);
    assert.equal((await get(category)).draft.title,'別タブの変更');
  } finally {await browser.close();}
});

test('UI review 13: compare a stale volume with the server without losing input or overwriting a newer writer',async()=>{
  const {openFixture}=await import('../tests/generated/reader-contract-driver.mjs');
  const {base,author,create,get,request,browser}=await openFixture();
  try{
    const series=await create('series',null,'保存競合を確認するシリーズ');
    const id=await create('volume',series,'当初の編名','当初のあらすじ');
    const update=async title=>{
      const node=await get(id);
      await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:node.revision,content:{...node.draft,title,body:'あらすじ '+title}});
    };
    const page=await author.newPage();
    page.setDefaultTimeout(7000);
    await page.goto(base+'/admin/series/'+series+'/stories/volumes/'+id+'/edit');
    const title=page.locator('.studio-editor input[data-field=title]');
    const body=page.locator('.studio-editor textarea[data-field=body]');
    await title.fill('手元の編名');
    await body.fill('手元のあらすじ');
    const save=page.getByRole('button',{name:'下書きを保存',exact:true});
    const review=page.getByRole('button',{name:'最新の下書きを確認',exact:true});
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    await page.route('**/api/admin/nodes/'+id,r=>r.abort('failed'));
    await save.click();
    await page.getByRole('alert').filter({hasText:'操作結果を確認できませんでした'}).waitFor();
    assert.equal(await review.count(),0);
    await page.unroute('**/api/admin/nodes/'+id);
    await update('別の編集者の編名');
    await save.click();
    await page.getByRole('alert').filter({hasText:'当初の編名'}).waitFor();
    assert.ok((await page.getByRole('alert').innerText()).includes('保存できませんでした'));
    const remote=await get(id);
    // A failed or mismatched read must never become an overwrite authorization.
    for(const status of [403,200]){
      await page.route('**/api/admin/editor-context?*',route=>route.fulfill({status,json:status===403?{}:[{...remote,editable:true,id:series}]}));
      await review.click();
      await page.waitForFunction(()=>!document.querySelector('.draft-conflict button')?.disabled);
      assert.equal(await dialog.count(),0);
      assert.equal(await title.inputValue(),'手元の編名');
      assert.equal((await get(id)).revision,remote.revision);
      await page.unroute('**/api/admin/editor-context?*');
    }
    await review.click();
    const content=await dialog.innerText();
    for(const text of ['別の編集者の編名','あらすじ 別の編集者の編名','手元の編名','手元のあらすじ'])assert.ok(content.includes(text),content);
    assert.ok(!content.includes(id));
    await dialog.getByRole('button',{name:'入力を保持して戻る'}).click();
    assert.equal(await title.inputValue(),'手元の編名');
    assert.equal(await body.inputValue(),'手元のあらすじ');
    assert.equal((await get(id)).revision,remote.revision);
    await review.click();
    await dialog.waitFor();
    await update('比較後の新しい編集');
    const refused=page.waitForResponse(r=>r.url().endsWith('/api/admin/nodes/'+id)&&r.status()===409);
    await dialog.getByRole('button',{name:'上書き保存'}).click();
    await refused;
    assert.equal((await get(id)).draft.title,'比較後の新しい編集');
    assert.equal(await title.inputValue(),'手元の編名');
    await review.click();
    assert.ok((await dialog.innerText()).includes('比較後の新しい編集'));
    await dialog.getByRole('button',{name:'上書き保存'}).click();
    await page.getByText('下書きを保存しました。',{exact:true}).waitFor();
    assert.equal((await get(id)).draft.title,'手元の編名');
    assert.equal((await get(id)).revision,remote.revision+2);
    assert.equal(await review.count(),0);
  }finally{await browser.close();}
});
