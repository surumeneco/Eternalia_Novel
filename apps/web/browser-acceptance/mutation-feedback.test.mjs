import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeMutationFeedback} from './mutation-feedback-observer.mjs';
test('A-CW02/04: memo save acknowledgement, read failure and mutation uncertainty',{timeout:240000},async()=>{const result=await observeMutationFeedback();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));});

import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

test('A-CW02/CM-13: acknowledged generation, lost response and confirmed deletion',{timeout:120000},async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const path='/admin/series/'+fixture.seriesA+'/memos', api=base+'/api'+path;
  const title='memo-generation-'+randomUUID(), headers={Origin:base};
  const browser=await chromium.launch({headless:true});
  let release=()=>{};
  try {
    const context=await browser.newContext({locale:'ja-JP'});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const create=await context.request.post(api,{headers,data:{title,body:'baseline',tags:[]}});assert.equal(create.status(),201,await create.text());const row=await create.json(), target=api+'/'+row.id;
    const read=async()=>{const r=await context.request.get(target);assert.equal(r.status(),200,await r.text());return r.json();};
    const page=await context.newPage();page.setDefaultTimeout(15000);
    await page.goto(base+path);
    const entry=page.locator('.memo-list button').filter({hasText:title});await entry.waitFor();await entry.click();
    const editor=page.locator('.memo-editor'),body=editor.locator('textarea'),save=editor.getByRole('button',{name:'保存',exact:true});
    let committedResolve;
    const committed=new Promise(resolve=>{committedResolve=resolve;});
    const gate=new Promise(resolve=>{release=resolve;});
    await page.route(target,async route=>{
      if(route.request().method()!=='PATCH'){await route.continue();return;}
      const response=await route.fetch();committedResolve(response.status());await gate;await route.fulfill({response});
    });
    await body.fill('sent generation');await save.click();assert.equal(await committed,200);
    await body.fill('later unsaved generation');release();
    await page.getByText('メモを保存しました。',{exact:true}).waitFor();
    assert.equal(await body.inputValue(),'later unsaved generation');
    const first=await read();assert.equal(first.body,'sent generation');assert.equal(first.revision,row.revision+1);
    await page.unroute(target);await save.click();await page.waitForFunction(()=>document.querySelector('.memo-editor button[type=submit]')?.disabled===false&&Array.from(document.querySelectorAll('main [role=status]')).some(e=>e.textContent==='メモを保存しました。'));
    const second=await read();assert.equal(second.body,'later unsaved generation');assert.equal(second.revision,first.revision+1);
    // The transport can lose a response even though the real mutation committed.
    await page.route(target,async route=>{if(route.request().method()==='PATCH'){const r=await route.fetch();assert.equal(r.status(),200,await r.text());await route.abort('failed');}else await route.continue();});
    await body.fill('committed but response lost');await save.click();
    await page.getByText('保存結果を確認できませんでした。最新の状態を確認してください。',{exact:true}).waitFor();
    assert.equal(await body.inputValue(),'committed but response lost');
    const lost=await read();assert.equal(lost.body,'committed but response lost');assert.equal(lost.revision,second.revision+1);
    assert.equal(await page.getByText('メモを保存しました。',{exact:true}).count(),0);
    await page.unroute(target);await page.close();
    // A confirmed DELETE removes only the target even if collection retrieval is unavailable.
    const next=await context.newPage();await next.goto(base+path);const selected=next.locator('.memo-list button').filter({hasText:title});await selected.waitFor();await selected.click();
    await next.route(api,async route=>{if(route.request().method()==='GET')await route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503}'});else await route.continue();});
    await next.getByRole('button',{name:'メモを削除',exact:true}).click();
    const dialog=next.getByRole('dialog');await dialog.waitFor();await dialog.getByRole('button',{name:'実行',exact:true}).click();
    await next.getByText('メモを削除しました。',{exact:true}).waitFor();assert.equal(await selected.count(),0);
    assert.equal((await context.request.get(target)).status(),404);
    assert.equal((await context.request.get(api)).status(),200);
  }finally{release();await browser.close();}
});
