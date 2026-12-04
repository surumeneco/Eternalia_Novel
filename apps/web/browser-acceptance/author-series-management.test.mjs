/** U27: canonical series management, real browser CRUD and DB scope. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
const base=process.env.HTTP_BASE_URL;
assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);

test('U27: series management entry, scoped tag creation, memo save and direct logical deletion', {timeout:120_000},async()=>{
  const browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:900}});
  await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
  const root=id=>'/admin/series/'+id;
  const api=id=>base+'/api'+root(id);
  const headers={Origin:base};
  const token=randomUUID(),ownTag='own-'+token,otherTag='other-'+token,title='memo-'+token;
  const a=fixture.seriesA,b=fixture.seriesB;
  try{
    const other=await context.request.post(api(b)+'/masters/tags',{headers,data:{group:'Scope',name:otherTag,order:0}});
    assert.equal(other.status(),201,await other.text());
    const otherMemo=await context.request.post(api(b)+'/memos',{headers,data:{title:'other-'+title,body:'other-series',tags:[]}});
    assert.equal(otherMemo.status(),201,await otherMemo.text());
    const page=await context.newPage();await page.goto(base+root(a));
    await page.locator('main a[href="'+root(a)+'/masters/tags"]').click();
    await page.waitForURL(url=>url.pathname===root(a)+'/masters/tags');
    await page.getByRole('textbox',{name:'新規タググループ'}).fill('Scope');
    await page.getByRole('textbox',{name:'新規名称'}).fill(ownTag);
    await page.getByRole('button',{name:'追加',exact:true}).click();
    await page.getByText('項目を追加しました。',{exact:true}).waitFor();
    const tags=await (await context.request.get(api(a)+'/masters/tags')).json();
    const own=tags.find(tag=>tag.name===ownTag);assert.ok(own);
    assert.ok(!tags.some(tag=>tag.name===otherTag));
    await page.goto(base+root(a));
    await page.locator('main a[href="'+root(a)+'/memos"]').click();
    await page.waitForURL(url=>url.pathname===root(a)+'/memos');
    await page.locator('.memo-grid').waitFor();
    assert.equal(await page.locator('.memo-list button').filter({hasText:'other-'+title}).count(),0);
    await page.getByRole('button',{name:'新規メモ',exact:true}).click();
    const editor=page.locator('.memo-editor');
    await editor.locator('input[maxlength="150"]').fill(title);
    await editor.locator('textarea').fill('scoped original');
    const select=editor.locator('select');
    assert.ok(!(await select.locator('option').allTextContents()).some(x=>x.includes(otherTag)));
    await select.selectOption(own.id);
    await editor.getByRole('button',{name:'タグを追加',exact:true}).click();
    await editor.getByRole('button',{name:'保存',exact:true}).click();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    const memos=await (await context.request.get(api(a)+'/memos')).json();
    const memo=memos.find(m=>m.title===title);assert.ok(memo);assert.equal(memo.seriesId,a);assert.deepEqual(memo.tags,[own.id]);
    await editor.locator('textarea').fill('scoped updated');
    await editor.getByRole('button',{name:'保存',exact:true}).click();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    await editor.getByRole('button',{name:'メモを削除',exact:true}).click();
    await page.locator('dialog[open]').getByRole('button',{name:'キャンセル',exact:true}).click();
    assert.equal(await editor.locator('textarea').inputValue(),'scoped updated');
    await editor.getByRole('button',{name:'メモを削除',exact:true}).click();
    await page.locator('dialog[open]').getByRole('button',{name:'実行',exact:true}).click();
    await page.getByText('メモを削除しました。',{exact:true}).waitFor();
    assert.equal((await context.request.get(api(a)+'/memos/'+memo.id)).status(),404);
    assert.equal((await context.request.get(api(b)+'/memos/'+(await otherMemo.json()).id)).status(),200);
    const anonymous=await browser.newContext();
    for(const path of [root(a)+'/memos',root(a)+'/masters/tags']){
      const anon=await anonymous.newPage();await anon.goto(base+path);await anon.waitForURL(url=>url.pathname==='/login');assert.equal(await anon.locator('.memo-grid,.master-table').count(),0);await anon.close();
    }
    await anonymous.close();
  }finally{await browser.close();}
});
