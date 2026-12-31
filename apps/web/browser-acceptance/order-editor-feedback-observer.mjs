/** Real disposable database / Chromium, with isolated HTTP response faults. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { selectUiLanguage } from './ui-language.mjs';
import { translateUiMessage } from '../app/composables/useUiLocale.ts';
import { selectSiblings, orderTitles, orderApply, moveRow } from './inline-order.mjs';
export async function observeOrderEditorFeedback(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='order-feedback-'+randomUUID(), headers={Origin:base};
    const create=async(kind,parentId,suffix)=>{const r=await ctx.request.post(base+'/api/admin/nodes',{headers,data:{kind,parentId,content:{title:prefix+'-'+suffix,body:suffix,details:{}}}});assert.equal(r.status(),201,await r.text());return (await r.json()).id;};
    const nodes=async()=>{const r=await ctx.request.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json();};
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const s=await create('series',null,'series'),v=await create('volume',s,'volume'),p=await create('part',v,'part'),q=await create('part',v,'other'),a=await create('chapter',p,'A'),b=await create('chapter',p,'B'),c=await create('chapter',q,'C');
    const originalC=await get(c),originalA=await get(a),originalB=await get(b);
    const page=await ctx.newPage();page.setDefaultTimeout(15000);const main=page.locator('main.site-main');
    await page.goto(base+'/admin/series/'+s+'/stories/chapters/'+a+'/edit');await page.locator('.studio-editor form input[data-field="title"]').first().waitFor();
    const jaHidden=!(await main.innerText()).includes('下書き改訂');await selectUiLanguage(page,'en');const enHidden=!(await main.innerText()).includes('Draft revision');await selectUiLanguage(page,'ja');
    const authCopyJa=translateUiMessage('studioAuthNotConfigured','ja'),authCopyEn=translateUiMessage('studioAuthNotConfigured','en');
    const authCopy=!/OAuth|PostgreSQL|DB|設定してください/i.test(authCopyJa)&&!/OAuth|PostgreSQL|database|configure/i.test(authCopyEn)&&authCopyJa.includes('利用できません')&&authCopyEn.includes('unavailable');
    const target=base+'/admin/series/'+s+'/stories/chapters', api=base+'/api/admin/order';
    await page.goto(target);await selectSiblings(page,p);const list=orderTitles(page);
    const ordered=()=>list.allInnerTexts(), before=[prefix+'-A',prefix+'-B'],after=[prefix+'-B',prefix+'-A'];
    const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), dbOrder=async()=> (await nodes()).filter(n=>n.parentId===p&&n.kind==='chapter').sort((a,b)=>a.order-b.order).map(n=>n.id);
    const submit=async()=>{
      await orderApply(page).click();
      const dialog=page.locator('dialog.eternalia-dialog[open]');await dialog.waitFor();
      const response=page.waitForResponse(r=>r.request().method()==='POST'&&r.url()===api);
      await dialog.locator('button.dialog-confirm').click();await response;
      await page.locator('.grid-tools [role=alert], .grid-tools .status-success').waitFor();
    };
    const discardAndRead=async()=>{
      await page.getByRole('button',{name:'変更を取り消す',exact:true}).click();
      await page.reload();await selectSiblings(page,p);
    };
    let writes=0;
    await page.route(api,async route=>{if(route.request().method()!=='POST'){await route.continue();return;}writes++;const response=await route.fetch();assert.equal(response.status(),200,await response.text());await route.fulfill({status:503,contentType:'application/json',body:'{"statusCode":503,"message":"internal transport test detail"}'});});
    await moveRow(page,prefix+'-Aを下へ移動');assert.deepEqual(await ordered(),after);await submit();
    const msg=(await main.locator('[role=alert]').allTextContents()).join(' ');
    const unknown=msg.includes('操作結果を確認できませんでした')&&!msg.includes('internal transport test detail')&&!msg.includes('競合')&&eq(await ordered(),after)&&eq(await dbOrder(),[b,a])&&writes===1;
    assert.ok(await orderApply(page).isDisabled());
    assert.ok(await page.locator('[data-parent-filter="part"]').isDisabled());
    assert.equal(await page.locator('.adjacent-order-actions button:enabled').count(),0);
    await page.getByRole('button',{name:'サーバーの表示順を確認',exact:true}).click();
    await main.getByText('サーバーの表示順は指定した順序と一致しています。',{exact:true}).waitFor();
    assert.equal(writes,1,'verification must not repeat the order request');
    await page.unroute(api);
    const reread=eq(await ordered(),after)&&await page.locator('[data-parent-filter="part"]').isEnabled();
    await moveRow(page,prefix+'-Aを上へ移動');await selectUiLanguage(page,'en');
    await page.route(api,async route=>{if(route.request().method()==='POST'){writes++;await route.fulfill({status:400,contentType:'application/json',body:'{"statusCode":400}'});}else await route.continue();});
    await submit();const rejected=(await main.locator('[role=alert]').allTextContents()).join(' ').includes(translateUiMessage('apiErrorInvalid','en'))&&eq(await ordered(),before)&&eq(await dbOrder(),[b,a])&&writes===2;
    await page.unroute(api);await selectUiLanguage(page,'ja');const stale=await get(a);const remote=await ctx.request.patch(base+'/api/admin/nodes/'+a,{headers,data:{expectedRevision:stale.revision,content:{...stale.draft,body:'remote edit',pages:['remote edit']}}});assert.equal(remote.status(),200,await remote.text());
    await submit();const conflictText=(await main.locator('[role=alert]').allTextContents()).join(' ');const conflict=/競合|更新/.test(conflictText)&&eq(await ordered(),before)&&eq(await dbOrder(),[b,a])&&(await get(a)).draft.body==='remote edit';
    // Explicit discard and reload, then the real expected-revision order update succeeds.
    await discardAndRead();await moveRow(page,prefix+'-Aを上へ移動');await submit();await main.getByText('順序を反映しました。',{exact:true}).waitFor();
    const recovered=reread&&eq(await ordered(),before)&&eq(await dbOrder(),[a,b]);const finalA=await get(a),finalB=await get(b);const isolated=eq(await get(c),originalC)&&finalA.draft.body==='remote edit'&&eq(finalB.draft,originalB.draft)&&eq(finalA.published,originalA.published)&&eq(finalB.published,originalB.published);
    const result={'出力.通常編集の内部改訂非表示':jaHidden&&enHidden,'出力.認証不可の操作案内':authCopy,'出力.並べ替え結果未確認':unknown,'出力.並べ替え拒否':rejected,'出力.競合入力保持':conflict,'出力.再取得と再操作':recovered,'出力.対象外不変':isolated};console.log('order/editor feedback observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
