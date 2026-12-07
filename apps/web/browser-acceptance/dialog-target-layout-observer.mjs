/** 320 §4.3 / A-DS10,13: actual publication confirmation at short reflow viewport. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observeDialogTargetLayout() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const out={'出力.件数と操作の可視性':true,'出力.一覧の独立スクロール':true,'出力.取消時選択と状態保持':true};
  const records=[];
  try {
    for (const viewport of [{width:1280,height:900},{width:320,height:568},{width:320,height:320}]) {
      const ctx=await browser.newContext({locale:'ja-JP',viewport,reducedMotion:'reduce'});
      await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      const page=await ctx.newPage();
      let mutations=0;
      page.on('request',r=>{if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/(publish|visibility)$/.test(new URL(r.url()).pathname))mutations++;});
      const response=await page.goto(base+'/admin/series/'+f.seriesA+'/publication');
      assert.equal(response.status(),200);
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      const rows=page.locator('.publication-row');
      await rows.first().waitFor();
      const count=await rows.count();assert.ok(count>=5,'fixture must contain multiple publication targets');
      const selectAll=page.locator('.batch-toolbar input[type=checkbox]');
      await selectAll.check();
      const selected=()=>rows.locator('input[type=checkbox]:checked').count();
      await page.waitForFunction(n=>document.querySelectorAll('.publication-row input[type=checkbox]:checked').length===n,count);
      const opener=page.locator('.batch-toolbar button').first();
      await opener.click();
      const dialog=page.locator('dialog.eternalia-dialog[open]'), list=dialog.locator('.dialog-targets');
      await dialog.waitFor();await list.waitFor();
      assert.equal(await list.locator('li').count(),count);
      const measure=()=>dialog.evaluate(d=>{
        const m=d.querySelector('#dialog-message'),a=d.querySelector('.dialog-actions'),l=d.querySelector('.dialog-targets');
        const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};};
        const bounds=rect(d),message=rect(m),actions=rect(a),items=rect(l);
        const visible=r=>r.top>=Math.max(0,bounds.top)-1&&r.bottom<=Math.min(innerHeight,bounds.bottom)+1&&r.left>=Math.max(0,bounds.left)-1&&r.right<=Math.min(innerWidth,bounds.right)+1;
        return {bounds,message,actions,items,messageVisible:visible(message),actionsVisible:visible(actions)&&[...a.querySelectorAll('button')].every(e=>visible(rect(e))),
          listVisible:visible(items),listHeight:l.clientHeight,listScrollHeight:l.scrollHeight,listScroll:l.scrollTop,dialogScroll:d.scrollTop,dialogHeight:d.clientHeight,dialogScrollHeight:d.scrollHeight,
          listFocused:document.activeElement===l,countText:m.textContent,window:[innerWidth,innerHeight]};
      });
      const before=await measure();
      const fixedCount=before.countText.includes(String(count))&&before.messageVisible;
      out['出力.件数と操作の可視性']&&=fixedCount&&before.actionsVisible&&before.listVisible&&before.listHeight>24;
      await list.focus();
      await page.keyboard.press('End');
      if(before.listScrollHeight>before.listHeight+1){
        // Native keyboard scrolling animates even with reduced motion in Chromium.
        // Observe the actual terminal position, not the first intermediate frame.
        await page.waitForFunction(()=>{const l=document.querySelector('dialog[open] .dialog-targets');return l.scrollTop+l.clientHeight>=l.scrollHeight-2;},undefined,{timeout:3000}).catch(()=>{});
      }
      const after=await measure();
      const scrollReached=after.listScrollHeight<=after.listHeight+1||after.listScroll+after.listHeight>=after.listScrollHeight-2;
      out['出力.一覧の独立スクロール']&&=scrollReached&&after.listFocused&&Math.abs(before.actions.top-after.actions.top)<=1&&Math.abs(before.message.top-after.message.top)<=1&&Math.abs(before.dialogScroll-after.dialogScroll)<=1&&after.actionsVisible;
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await page.waitForFunction(()=>!document.querySelector('.batch-toolbar button')?.disabled);
      out['出力.取消時選択と状態保持']&&=await selected()===count&&mutations===0;
      records.push({viewport,count,before,after,scrollReached,selectedAfter:await selected(),mutations});
      await ctx.close();
    }
    console.log('dialog layout evidence',JSON.stringify(records));
    console.log('dialog layout observed',JSON.stringify(out));
    return out;
  }finally{await browser.close();}
}
