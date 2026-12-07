import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeConfirmationDialogContext(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const root='/admin/series/'+f.seriesA, marker='dialog-'+randomUUID();
  const browser=await chromium.launch({headless:true});
  const evidence=[];
  try{
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:320,height:568},reducedMotion:'reduce'});
    await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const api=ctx.request, headers={Origin:base};
    const nodes=async()=>{const r=await api.get(base+'/api/admin/nodes');assert.equal(r.status(),200);return await r.json()};
    const title=marker+'-target';
    const created=await api.post(base+'/api/admin/nodes',{headers,data:{kind:'tip',parentId:f.category,content:{title,body:'確認対象',details:{}}}});
    assert.equal(created.status(),201,await created.text());const node=await created.json();
    const saved=(await nodes()).find(n=>n.id===node.id), parent=(await nodes()).find(n=>n.id===f.category);
    assert.ok(saved&&parent);
    const page=await ctx.newPage();page.setDefaultTimeout(12000);
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const settle=async()=>{await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));await page.waitForLoadState('networkidle');await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
    async function goto(path){const r=await page.goto(base+path,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200,path);await settle()}
    async function observe(label){
      await dialog.waitFor();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
      const v=await dialog.evaluate(d=>{
        const b=d.querySelector('button.dialog-confirm'),cancel=d.querySelector('.dialog-actions button:first-child');
        const box=d.getBoundingClientRect(),cr=cancel.getBoundingClientRect(),br=b.getBoundingClientRect();
        return {text:d.innerText,accept:b.textContent.trim(),danger:b.classList.contains('action-danger'),
          cancelFocus:document.activeElement===cancel,named:!!d.getAttribute('aria-labelledby')&&!!document.getElementById(d.getAttribute('aria-labelledby')),
          contained:box.left>=0&&box.top>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1,
          reachable:Math.min(cr.width,cr.height,br.width,br.height)>=44&&d.scrollWidth<=d.clientWidth+1};
      });
      evidence.push({label,...v});return v;
    }
    async function cancelAndFocus(trigger){
      await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
      return await trigger.evaluate(e=>document.activeElement===e);
    }
    await goto(root+'/settings/tips/'+node.id+'/edit');
    const del=page.getByRole('button',{name:'この項目を削除',exact:true}), input=page.locator('main .studio-editor input[required][maxlength="150"]').first();
    await del.waitFor();await del.click();
    const deletion=await observe('node-delete');
    const restore=await cancelAndFocus(del);
    await input.fill(title+'-unsaved');await del.click();
    const discard=await observe('node-dirty-delete');
    await dialog.locator('button.dialog-confirm').click();
    // The second, independently requested confirmation must remain open.
    let chained=false;
    try{await page.waitForFunction(t=>{const d=document.querySelector('dialog.eternalia-dialog[open]');return d?.textContent?.includes(t)&&d?.querySelector('.dialog-confirm')?.textContent?.includes('削除')},parent.draft.title,{timeout:1800});chained=true}catch{}
    if(await dialog.count()){const follow=await observe('node-second-delete');await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});}
    const held=await input.inputValue()===title+'-unsaved';
    await input.fill(title);
    const unchanged=JSON.stringify((await nodes()).find(n=>n.id===node.id))===JSON.stringify(saved);
    // Two same-named catalog records in distinct kinds: identify the actual row.
    const kind=marker+'-kind', name='同名項目', apiPath=base+'/api/admin/masters/classifications';
    const masterResponse=await api.post(apiPath,{headers,data:{kind,name,value:'保存値',order:1}});
    assert.equal(masterResponse.status(),201,await masterResponse.text());const master=await masterResponse.json();
    const otherResponse=await api.post(apiPath,{headers,data:{kind:kind+'-other',name,value:'別の値',order:2}});
    assert.equal(otherResponse.status(),201,await otherResponse.text());
    await goto('/admin/masters/classifications');
    const table=page.locator('main .master-table');
    await page.waitForFunction(kind=>[...document.querySelectorAll('.master-table tbody input')].some(x=>x.value===kind),kind);
    const idx=await table.locator('tbody tr').evaluateAll((rows,kind)=>rows.findIndex(tr=>[...tr.querySelectorAll('input')].some(i=>i.value===kind)),kind);
    assert.ok(idx>0);const row=table.locator('tbody tr').nth(idx), value=row.getByLabel('値',{exact:true});
    await value.fill('未保存の値');const discardRow=row.getByRole('button',{name:'未保存入力を破棄',exact:true});
    await discardRow.click();const masterDiscard=await observe('master-discard');
    const masterFocus=await cancelAndFocus(discardRow), masterHeld=await value.inputValue()==='未保存の値';
    await value.fill('保存値');
    await goto(root+'/publication');
    // Current fixture chapter's saved draft has a different title; identify by stable row selection ID.
    const targetRow=page.locator('main .publication-row').filter({has:page.locator('input[type="checkbox"][value="'+f.chapter+'"]')});
    await targetRow.waitFor();const date=targetRow.locator('input[type="datetime-local"]');
    const originalDate=await date.inputValue();
    const changedDate=originalDate==='2040-03-04T12:34'?'2041-03-04T12:34':'2040-03-04T12:34';
    await date.fill(changedDate);const discardDate=targetRow.getByRole('button',{name:'未保存入力を破棄',exact:true});
    await discardDate.click();const publication=await observe('date-discard');
    const dateFocus=await cancelAndFocus(discardDate),dateHeld=await date.inputValue()===changedDate;
    await date.fill(originalDate);
    const currentMaster=(await(await api.get(apiPath)).json()).find(x=>x.id===master.id);
    const currentChapter=(await nodes()).find(n=>n.id===f.chapter);
    const result={
      '出力.安全初期フォーカス':evidence.every(v=>v.cancelFocus&&v.named),
      '出力.取消復帰':restore&&masterFocus&&dateFocus,
      '出力.削除対象と確定動詞':deletion.text.includes(title)&&deletion.text.includes(parent.draft.title)&&deletion.accept==='削除'&&deletion.danger,
      '出力.行破棄対象':masterDiscard.text.includes(kind)&&masterDiscard.text.includes(name)&&masterDiscard.accept==='変更を破棄'&&publication.text.includes(currentChapter.draft.title)&&publication.accept==='変更を破棄',
      '出力.連続確認':chained&&discard.accept==='変更を破棄',
      '出力.入力と永続状態維持':held&&unchanged&&masterHeld&&dateHeld&&JSON.stringify(currentMaster)===JSON.stringify(master),
      '出力.狭幅到達性':evidence.every(v=>v.contained&&v.reachable)
    };
    console.log('confirmation dialog evidence',JSON.stringify({evidence,restore,masterFocus,dateFocus,held,unchanged,masterHeld,dateHeld,chained}));
    console.log('confirmation dialog observed',JSON.stringify(result));return result;
  }finally{await browser.close()}
}
