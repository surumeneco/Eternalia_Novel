import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { selectUiLanguage } from './ui-language.mjs';

/** Real scoped memo API and PostgreSQL; inject only transport/GET faults. */
export async function observeMutationFeedback() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const path='/admin/series/'+fixture.seriesA+'/memos', api=base+'/api'+path;
  const prefix='memo-feedback-'+randomUUID(), headers={Origin:base};
  const browser=await chromium.launch({headless:true});
  try {
    const context=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const list=async()=>{const r=await context.request.get(api);assert.equal(r.status(),200,await r.text());return r.json();};
    const create=async(title,body)=>{const r=await context.request.post(api,{headers,data:{title,body,tags:[]}});assert.equal(r.status(),201,await r.text());return r.json();};
    const original=await create(prefix+'-original','original body');
    async function open(){const p=await context.newPage();p.setDefaultTimeout(15000);await p.goto(base+path);await p.locator('.memo-list button').filter({hasText:original.title}).waitFor();return p;}
    const editor=p=>p.locator('.memo-editor');
    const name=p=>editor(p).locator('input[data-field="title"]');
    const body=p=>editor(p).locator('textarea');
    const save=p=>editor(p).getByRole('button',{name:'保存',exact:true});
    const done=async p=>p.waitForFunction(()=>{const main=document.querySelector('main.site-main');const b=main?.querySelector('.memo-editor button[type=submit]');return main&&(!b||!b.disabled)&&Array.from(main.querySelectorAll('[role=alert],[role=status]')).some(e=>e.textContent.trim()&&!['読み込み中です。','読み込み中…','読み込み中...','Loading…','Loading...'].includes(e.textContent.trim()));});
    async function blockGet(p){await p.route(api,async route=>{if(route.request().method()==='GET')await route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503,"message":"test unavailable"}'});else await route.continue();});}
    const alert=p=>p.locator('main.site-main [role=alert]');
    const saved=p=>p.locator('main.site-main [role=status]').filter({hasText:'メモを保存しました。'});
    const formMatches=async(p,t,b)=>await name(p).count()===1&&await name(p).inputValue()===t&&await body(p).inputValue()===b;
    // A committed POST returns the complete record even when any subsequent GET fails.
    let p=await open();await blockGet(p);await p.getByRole('button',{name:'新規メモ',exact:true}).click();
    const createdTitle=prefix+'-created';await name(p).fill(createdTitle);await body(p).fill('created body');await save(p).click();await done(p);
    const created=(await list()).find(m=>m.title===createdTitle);assert.ok(created,'POST must actually commit');
    const newAcknowledged=await formMatches(p,createdTitle,'created body')&&await saved(p).count()===1&&await p.locator('.memo-list button').filter({hasText:createdTitle}).count()===1;
    await p.close();
    // Existing edit acknowledges the new revision; independent explicit refresh must retain old values on error.
    p=await open();await p.locator('.memo-list button').filter({hasText:original.title}).click();await blockGet(p);
    await body(p).fill('updated body');await save(p).click();await done(p);
    const first=(await list()).find(m=>m.id===original.id);assert.equal(first.body,'updated body');assert.equal(first.revision,original.revision+1);
    const editAcknowledged=await formMatches(p,original.title,'updated body')&&await saved(p).count()===1;
    let secondSave=false, stale=false;
    // Don't block the rest of Red if the old implementation lost its form or uses a stale revision.
    if(await body(p).count()===1){
      await body(p).fill('second body');await save(p).click();await done(p);
      const second=(await list()).find(m=>m.id===original.id);
      secondSave=second.body==='second body'&&second.revision===first.revision+1&&await formMatches(p,original.title,'second body');
      // Reopen independently for the explicit failed-read scenario.
    }
    await p.close();
    p=await open();await p.locator('.memo-list button').filter({hasText:original.title}).click();const currentBody=await body(p).inputValue();await blockGet(p);
    await p.locator('.memo-editor > .heading-actions').getByRole('button',{name:'メモを再読込',exact:true}).click();await alert(p).first().waitFor();
    stale=await formMatches(p,original.title,currentBody)&&(await alert(p).allTextContents()).join(' ').includes('前回取得時の内容');
    await p.unroute(api);await p.locator('.memo-editor > .heading-actions').getByRole('button',{name:'メモを再読込',exact:true}).click();await p.waitForFunction(()=>!document.querySelector('main.site-main .memo-editor > .heading-actions button')?.disabled);
    const recovered=await formMatches(p,original.title,currentBody)&&await alert(p).count()===0;
    await p.close();
    // 503 / connection uncertainty is not proof of a conflict. Inject at the HTTP boundary.
    p=await open();await p.locator('.memo-list button').filter({hasText:original.title}).click();await body(p).fill('unsaved after fault');
    await p.route(api+'/'+original.id,async route=>{if(route.request().method()==='PATCH')await route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503,"message":"internal test detail"}'});else await route.continue();});
    await save(p).click();await done(p);
    const ja=(await alert(p).allTextContents()).join(' '), jaUnknown=ja.includes('保存結果を確認できませんでした')&&!ja.includes('競合')&&!ja.includes('internal test detail')&&await body(p).inputValue()==='unsaved after fault';
    await selectUiLanguage(p,'en');await editor(p).getByRole('button',{name:'Save',exact:true}).click();await done(p);
    const en=(await alert(p).allTextContents()).join(' '), enUnknown=en.includes('could not be confirmed')&&!en.includes('revision conflict')&&await body(p).inputValue()==='unsaved after fault';
    await p.unroute(api+'/'+original.id);
    const beforeConflict=(await list()).find(m=>m.id===original.id);
    const concurrent=await context.request.patch(api+'/'+original.id,{headers,data:{title:original.title,body:'concurrent change',tags:[],expectedRevision:beforeConflict.revision}});assert.equal(concurrent.status(),200,await concurrent.text());
    await editor(p).getByRole('button',{name:'Save',exact:true}).click();await done(p);
    const conflict=(await alert(p).allTextContents()).join(' ').includes('Another edit has changed this item')&&await body(p).inputValue()==='unsaved after fault';
    const after=(await list()).find(m=>m.id===original.id);const isolation=after.body==='concurrent change'&&after.revision===beforeConflict.revision+1&&(await list()).filter(m=>m.title===createdTitle).length===1;
    await p.close();
    const tagUrl=base+'/api/admin/series/'+fixture.seriesA+'/masters/tags';
    const tagName='catalog-'+randomUUID();
    const tagResponse=await context.request.post(tagUrl,{headers,data:{group:'memo',name:tagName,order:0}});
    assert.equal(tagResponse.status(),201,await tagResponse.text());const tag=await tagResponse.json();
    const taggedResponse=await context.request.post(api,{headers,data:{title:prefix+'-tagged',body:'tagged note',tags:[tag.id]}});
    assert.equal(taggedResponse.status(),201,await taggedResponse.text());const tagged=await taggedResponse.json();
    p=await context.newPage();p.setDefaultTimeout(15000);
    let readFail=true,tagCalls=0,otherReads=0,writeCalls=0;
    const tagHandler=async r=>{tagCalls++;if(readFail)await r.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503,"message":"test tag read failure"}'});else await r.continue();};
    await p.route(tagUrl,tagHandler);
    await p.goto(base+path);await p.locator('.memo-list button').filter({hasText:tagged.title}).waitFor();
    await selectUiLanguage(p,'ja');
    const memoSearch=p.locator('.memo-sidebar input[type=search]');
    const memoRow=p.locator('.memo-list button').filter({hasText:original.title});
    const taggedRow=p.locator('.memo-list button').filter({hasText:tagged.title});
    const sidebar=p.locator('.memo-sidebar');
    await memoSearch.fill(tagName);await p.waitForFunction(()=>document.querySelectorAll('.memo-list li').length===0);
    const tagAlert=sidebar.locator('[role="alert"]').filter({hasText:'タグマスタを取得できません'});
    const retry=tagAlert.getByRole('button',{name:'再試行',exact:true});
    const initialTagFailure=await retry.count()===1&&await sidebar.getByText('タグ名による検索結果は未確認です。',{exact:true}).count()===1&&await sidebar.getByText('条件に一致するメモはありません。',{exact:true}).count()===0;
    await memoSearch.fill('');await memoRow.click();
    await body(p).fill('unsaved tag recovery');await memoSearch.fill(tagName);
    const beforeTagRetry=await list();
    const capture=r=>{if(r.url()===api&&r.method()==='GET')otherReads++;if(r.url().startsWith(base+'/api/admin/')&&['POST','PATCH','PUT','DELETE'].includes(r.method()))writeCalls++;};
    p.on('request',capture);
    let tagRecovered=false;
    if(await retry.count()===1){
      const oldCalls=tagCalls;readFail=false;
      const [response]=await Promise.all([p.waitForResponse(r=>r.url()===tagUrl&&r.status()===200),retry.click()]);
      await response.finished();await taggedRow.waitFor();
      tagRecovered=await tagAlert.count()===0&&await memoSearch.inputValue()===tagName&&await formMatches(p,original.title,'unsaved tag recovery')&&tagCalls>oldCalls&&otherReads===0&&writeCalls===0&&JSON.stringify(await list())===JSON.stringify(beforeTagRetry);
    }
    p.off('request',capture);
    const result={'出力.新規保存反映':newAcknowledged,'出力.更新保存反映':editAcknowledged,'出力.次回保存改訂':secondSave,'出力.再取得失敗保持':stale&&recovered,'出力.結果未確認分離':jaUnknown&&enUnknown,'出力.競合入力保持':conflict,'出力.保存境界保持':isolation,'出力.メモタグ検索失敗表示':initialTagFailure,'出力.タグ再試行と編集入力保持':tagRecovered};
    console.log('mutation feedback observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
