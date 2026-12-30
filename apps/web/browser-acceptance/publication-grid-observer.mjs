/** A16/R-07 fixed scenario. Real disposable DB, HTTP and Chromium; simulated response loss only at the named request boundary. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observePublicationGrid(action) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  const base = process.env.HTTP_BASE_URL;
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const out = Object.fromEntries(['同系列表','資料種別と日時絞込','日時順','範囲逆転','狭幅表操作','非表示選択明示','取消保持','対象固定','部分結果','不明再試行保護','失敗のみ再試行','別行日時保持','読戻し失敗保護'].map(key => ['出力.'+key, false]));
  const browser = await chromium.launch({ headless: true });
  try {
    const ctx = await browser.newContext({ viewport:{width:390,height:844}, locale:'ja-JP', timezoneId:'America/Los_Angeles' });
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix = 'publication-grid-'+randomUUID(), headers = {Origin:base};
    const request = async (method,path,data) => {
      const response=await ctx.request.fetch(base+path,{method,headers,data});
      assert.ok(response.ok(), `${method} ${path}: ${response.status()} ${await response.text()}`);
      return response.json();
    };
    const nodes=()=>request('GET','/api/admin/nodes');
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,suffix)=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+suffix,body:suffix,details:{}}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const s=await make('series',null,'series'), p=await make('category',s,'category-A'), q=await make('category',s,'category-B');
    const a=await make('tip',p,'same-name'), b=await make('tip',q,'same-name'), c=await make('tip',p,'third'), u=await make('tip',p,'unpublished');
    for (const id of [s,p,q,a,b,c]) await mutate(id,'publish');
    const past=Date.parse('2020-02-03T00:15:00Z'), later=Date.parse('2099-02-03T00:15:00Z');
    for (const [id,time] of [[a,past],[b,later],[c,past+1000]]) await mutate(id,'visibility',{isPublic:true,publicSince:time});
    const foreign=(await nodes()).find(n=>n.id===fixture.word);assert.ok(foreign);
    const initial=new Map((await nodes()).map(n=>[n.id,n]));
    const page=await ctx.newPage(); await page.goto(base+'/admin/series/'+s+'/publication');
    const rows=page.locator('.publication-row');
    const row=id=>rows.filter({has:page.locator('input[type="checkbox"][value="'+id+'"]')});
    const check=id=>row(id).locator('input[type="checkbox"]');
    const date=id=>row(id).locator('input[type="datetime-local"]');
    const hide=page.getByRole('button',{name:'選択項目を非公開にする',exact:true});
    const show=page.getByRole('button',{name:'選択項目の公開設定を公開にする',exact:true});
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    await row(a).waitFor();
    const table=page.getByRole('table');
    const kinds=page.getByLabel('資料種別',{exact:true});
    const more = page.locator('.publication-filters details.advanced-filters summary');
    await more.click();
    const start=page.getByLabel('公開日時（開始・JST）',{exact:true});
    const end=page.getByLabel('公開日時（終了・JST）',{exact:true});
    const sort=page.getByLabel('並び順',{exact:true});
    const columns=['選択','名称','資料種別','所属','公開状態','公開開始（JST）','閲覧','操作'];
    out['出力.同系列表']=await table.count()===1 &&
      JSON.stringify(await table.getByRole('columnheader').allInnerTexts())===JSON.stringify(columns)&&
      await row(s).count()===0&&await row(foreign.id).count()===0&&await page.getByLabel('シリーズを選択').count()===0&&
      await row(a).getByRole('rowheader').count()===1&&await row(a).getByText(prefix+'-category-A',{exact:true}).count()===1;
    // The old implementation has no comparison table or kind/date controls. This is the expected Red, not a missing-selector exception.
    if (await kinds.count()!==1||await start.count()!==1||await end.count()!==1||await sort.count()!==1||await table.count()!==1) {
      console.log('publication grid observed',JSON.stringify(out));return out;
    }
    await page.getByLabel('領域',{exact:true}).selectOption('tips');
    await kinds.selectOption('tip');
    const ids=()=>rows.locator('input[type="checkbox"]').evaluateAll(nodes=>nodes.map(n=>n.value));
    const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    await start.fill('2020-02-03T09:15');await end.fill('2020-02-03T09:15');
    await page.waitForFunction(id=>document.querySelectorAll('.publication-row').length===1&&document.querySelector('.publication-row input[type=checkbox]')?.value===id,a);
    out['出力.資料種別と日時絞込']=eq(await ids(),[a])&&await row(p).count()===0&&await row(c).count()===0&&await row(u).count()===0;
    await more.click();
    assert.equal(await start.isVisible(),false);
    assert.match(await page.locator('.active-range').innerText(),/2020-02-03 09:15/);
    await page.getByRole('button',{name:'日時条件を解除'}).click();
    assert.equal(await page.locator('.active-range').count(),0);
    await more.click();
    await sort.selectOption('date-desc');
    out['出力.日時順']=eq(await ids(),[b,c,a,u]);
    await sort.selectOption('date-asc');
    out['出力.日時順']&&=eq(await ids(),[a,c,b,u]);
    await sort.selectOption('hierarchy');
    await check(a).check();await start.fill('2021-01-01T00:00');await end.fill('2020-01-01T00:00');
    out['出力.範囲逆転']=await page.getByRole('alert').filter({hasText:'終了日時は開始日時以降にしてください。'}).count()===1&&await hide.isDisabled()&&await check(a).isChecked();
    await start.fill('');await end.fill('');
    await page.setViewportSize({width:320,height:844});
    const scroller=page.locator('.publication-table-scroller');
    await scroller.focus();
    const geometry=await page.evaluate(()=>{const el=document.querySelector('.publication-table-scroller');return {focused:document.activeElement===el,tableOverflow:el.scrollWidth>el.clientWidth,docFits:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};});
    const edit=row(a).getByRole('link',{name:'編集',exact:true}); await edit.focus();
    const actionVisible=await edit.evaluate(el=>{const a=el.getBoundingClientRect(),b=el.closest('.publication-table-scroller').getBoundingClientRect();return document.activeElement===el&&a.left>=b.left-1&&a.right<=b.right+1;});
    out['出力.狭幅表操作']=geometry.focused&&!geometry.tableOverflow&&geometry.docFits&&actionVisible;
    await page.setViewportSize({width:390,height:844});
    await check(b).check();await check(c).check();
    await row(b).locator('.publication-date summary').click();
    const unsaved='2032-04-05T07:30';await date(b).fill(unsaved);
    await start.fill('2020-02-03T09:15');await end.fill('2020-02-03T09:15');
    const allCommands=page.locator('.batch-toolbar button');
    assert.equal(await allCommands.count(),4);
    assert.equal(await allCommands.evaluateAll(items=>items.every(el=>el.disabled)),true,'hidden selections lock every batch action');
    out['出力.非表示選択明示']=await hide.isDisabled()&&await page.getByRole('status').filter({hasText:'非表示の選択：'}).count()===1&&await page.getByRole('status').filter({hasText:'非表示の選択：'}).textContent().then(t=>t.includes(prefix+'-category-B')&&t.includes(prefix+'-third'));
    await page.getByRole('button',{name:'非表示の選択を解除',exact:true}).click();
    out['出力.非表示選択明示']&&=await check(a).isChecked()&&!(await hide.isDisabled());
    await start.fill('');await end.fill('');
    out['出力.非表示選択明示']&&=!(await check(b).isChecked())&&!(await check(c).isChecked());
    await check(b).check();await check(c).check();
    const sent=[];page.on('request',r=>{const path=new URL(r.url()).pathname;if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/visibility$/.test(path))sent.push({id:path.split('/').at(-2),body:r.postDataJSON()});});
    await hide.click();await dialog.waitFor();
    const targetList=await dialog.locator('.dialog-targets li').allInnerTexts();
    out['出力.対象固定']=targetList.length===3&&targetList.some(t=>t.includes(prefix+'-category-A')&&t.includes(prefix+'-same-name'))&&targetList.some(t=>t.includes(prefix+'-category-B')&&t.includes(prefix+'-same-name'))&&targetList.some(t=>t.includes(prefix+'-third'));
    async function snapshot() {
      const selections = await Promise.all([a,b,c].map(id => check(id).isChecked()));
      const unknown = await rows.locator('[data-batch-result="unknown"]').count();
      return {
        '出力.確認中':await dialog.isVisible(),
        '出力.選択行数':selections.filter(Boolean).length,
        '出力.結果未確認':unknown > 0,
        '出力.別行日時あり':await date(b).inputValue() === unsaved,
      };
    }
    if (action) {
      for (const field of ['同系列表','資料種別と日時絞込','日時順','範囲逆転','狭幅表操作','非表示選択明示','対象固定'])
        assert.ok(out['出力.'+field], field);
    }
    if (action === '三件を確認') { assert.equal(sent.length,0); return await snapshot(); }
    await dialog.locator('button').first().click();
    await dialog.waitFor({state:'hidden'});
    out['出力.取消保持']=(await Promise.all([a,b,c].map(id=>check(id).isChecked()))).every(Boolean)&&await date(b).inputValue()===unsaved&&sent.length===0;
    if (action === '取消') {
      assert.ok(out['出力.取消保持'], '取消保持');
      return await snapshot();
    }
    // Definitive conflict for B, real successful mutation with intentionally lost response for C.
    const beforeB=await get(b);
    await request('PATCH','/api/admin/nodes/'+b,{expectedRevision:beforeB.revision,content:{...beforeB.draft,body:'externally edited'}});
    let cServerStatus=0;
    const lostRoute='**/api/admin/nodes/'+c+'/visibility';
    await page.route(lostRoute,async route=>{const response=await route.fetch();cServerStatus=response.status();await route.fulfill({status:503,contentType:'application/json',body:'{"message":"response lost"}'});});
    await hide.click();await dialog.waitFor();await dialog.locator('button.dialog-confirm').click();
    await row(a).locator('[data-batch-result="success"]').waitFor();
    await row(b).locator('[data-batch-result="failed"]').waitFor();
    await row(c).locator('[data-batch-result="unknown"]').waitFor();
    const after=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.対象固定']&&=sent.length===3&&new Set(sent.map(x=>x.id)).size===3&&sent.every(x=>[a,b,c].includes(x.id)&&x.body.expectedRevision===initial.get(x.id).revision&&x.body.isPublic===false&&x.body.publicSince===initial.get(x.id).publicSince);
    out['出力.部分結果']=cServerStatus===200&&!after.get(a).isPublic&&after.get(b).isPublic&&!after.get(c).isPublic&&!(await check(a).isChecked())&&await check(b).isChecked()&&await check(c).isChecked()&&eq(after.get(u),initial.get(u))&&eq(after.get(foreign.id),foreign)&&await page.getByText('1件：非公開にしました。',{exact:true}).count()===1&&await page.getByText('失敗 1件、結果未確認 1件',{exact:true}).count()===1;
    out['出力.別行日時保持']=await date(b).inputValue()===unsaved&&await row(b).getByRole('alert').filter({hasText:'未保存日時を保持しています。'}).count()===1&&after.get(b).publicSince===initial.get(b).publicSince;
    const ack=row(c).getByRole('button',{name:'確認済みとして選択解除',exact:true});
    out['出力.不明再試行保護']=await hide.isDisabled()&&await row(c).getByRole('button',{name:'公開に戻す',exact:true}).isDisabled()&&!(await ack.isDisabled());
    if (action === '競合と応答喪失') {
      assert.ok(out['出力.対象固定'], '対象固定');
      assert.ok(out['出力.部分結果'], '部分結果');
      assert.ok(out['出力.別行日時保持'], '別行日時保持');
      assert.ok(out['出力.不明再試行保護'], '不明再試行保護');
      return await snapshot();
    }
    await page.unroute(lostRoute);
    await ack.click();await hide.click();await dialog.waitFor();const retryTargets=await dialog.locator('.dialog-targets li').allInnerTexts();await dialog.locator('button.dialog-confirm').click();
    await row(b).locator('[data-batch-result="success"]').waitFor();
    const afterRetry=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.失敗のみ再試行']=retryTargets.length===1&&retryTargets[0].includes(prefix+'-category-B')&&sent.length===4&&sent[3].id===b&&sent[3].body.expectedRevision===after.get(b).revision&&!afterRetry.get(b).isPublic&&eq(afterRetry.get(c),after.get(c));
    out['出力.別行日時保持']&&=await date(b).inputValue()===unsaved&&afterRetry.get(b).publicSince===initial.get(b).publicSince;
    if (action === '失敗分を再試行') {
      assert.ok(out['出力.失敗のみ再試行'], '失敗のみ再試行');
      assert.ok(out['出力.別行日時保持'], '別行日時保持');
      return await snapshot();
    }
    // A confirmed write with a failed subsequent read must remain unverified and non-repeatable.
    await check(a).check();
    const readRoute='**/api/admin/series/'+s+'/publication';
    await page.route(readRoute,async route=>{if(route.request().method()==='GET')await route.fulfill({status:503,contentType:'application/json',body:'{"message":"readback unavailable"}'});else await route.continue();});
    await show.click();await dialog.waitFor();await dialog.locator('button.dialog-confirm').click();
    await page.getByText('公開管理データを取得できません。',{exact:true}).waitFor();
    await row(a).locator('[data-batch-result="unknown"]').waitFor();
    const ackA=row(a).getByRole('button',{name:'確認済みとして選択解除',exact:true});
    out['出力.読戻し失敗保護']=(await get(a)).isPublic&&await check(a).isChecked()&&await ackA.isDisabled()&&await hide.isDisabled()&&await row(b).getByRole('button',{name:'公開に戻す',exact:true}).isDisabled()&&await date(b).inputValue()===unsaved&&await page.getByText('1件：公開しました。',{exact:true}).count()===0;
    if (action === '読戻しに失敗') {
      assert.ok(out['出力.読戻し失敗保護'], '読戻し失敗保護');
      return await snapshot();
    }
    await page.unroute(readRoute);await page.getByRole('button',{name:'再読込',exact:true}).click();await ackA.waitFor();
    await page.waitForFunction(id=>!document.querySelector('.publication-row input[type=checkbox][value="'+id+'"]').closest('tr').querySelector('button[data-ack-unknown]').disabled,a);
    out['出力.読戻し失敗保護']&&=!(await ackA.isDisabled());await ackA.click();
    out['出力.読戻し失敗保護']&&=!(await check(a).isChecked())&&await date(b).inputValue()===unsaved;
    if (action === '再読込後に確認') {
      for (const [field,value] of Object.entries(out)) assert.ok(value,field);
      return await snapshot();
    }
    console.log('publication grid observed',JSON.stringify(out));return out;
  } finally { await browser.close(); }
}
