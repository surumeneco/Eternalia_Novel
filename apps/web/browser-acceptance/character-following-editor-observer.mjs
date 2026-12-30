/** A-LC02/03: observe 120 real characters, selected relationship controls and stored ID links. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { adminEditorUrl } from './admin-editor-url.mjs';

export async function observeCharacterFollowingEditor() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  const records=[];
  try {
    for(const width of [1280,320]){
      const ctx=await browser.newContext({locale:'ja-JP',viewport:{width,height:844},reducedMotion:'reduce'});
      await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
      const prefix='following-'+randomUUID(),headers={Origin:base};
      const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
      const chars=Array.from({length:120},(_,i)=>({id:randomUUID(),glyph:String.fromCodePoint(0x4e00+i),pronunciation:'sound-'+i,canStart:true,canEnd:i%2===0,nextIds:[]}));
      chars[0].nextIds=[chars[1].id];chars[2].nextIds=[chars[1].id,chars[2].id];chars[119].nextIds=[chars[2].id];
      const s=(await request('POST','/api/admin/nodes',{kind:'series',parentId:null,content:{title:prefix,body:'',details:{}}})).id;
      const l=(await request('POST','/api/admin/nodes',{kind:'language',parentId:s,content:{title:prefix,body:'',details:{characters:JSON.stringify(chars),wordClasses:'[]'}}})).id;
      const page=await ctx.newPage();page.setDefaultTimeout(30000);
      const response=await page.goto(await adminEditorUrl(page,base,l));assert.equal(response.status(),200);
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      const group=page.locator('.language-structure > fieldset').first(),rows=group.locator('.symbol-entry');
      await rows.nth(119).waitFor();assert.equal(await rows.count(),120);
      const counts=[await group.locator('.following-grid input').count()];
      const singlePanels=[await group.locator('.following-grid').count()];
      async function select(index){
        const row=rows.nth(index),legacy=row.locator('.following-grid');
        if(await legacy.count())return legacy;
        const button=row.locator('button[aria-expanded]');
        await button.waitFor();
        if(await button.getAttribute('aria-expanded')!=='true')await button.click();
        await page.waitForFunction(i=>document.querySelectorAll('.language-structure > fieldset:first-child .symbol-entry')[i]?.querySelector('button[aria-expanded="true"]'),index);
        const panel=group.locator('.following-grid');await panel.waitFor();assert.equal(await panel.count(),1);
        return panel;
      }
      const observeCounts=async()=>{counts.push(await group.locator('.following-grid input').count());singlePanels.push(await group.locator('.following-grid').count());};
      let panel=await select(0);assert.equal(await panel.locator('input').count(),120);
      const legend=()=>panel.evaluate(e=>e.closest('fieldset')?.querySelector('legend')?.textContent?.trim()??'');
      const sourceFirst=(await legend()).includes('文字 1 '+chars[0].glyph);
      const distinctTargets=await panel.locator('label').evaluateAll(es=>es.length===120&&es[0].textContent.trim()!==es[1].textContent.trim());
      const firstInitial=await panel.locator('input').nth(1).isChecked();
      await panel.locator('input').nth(0).check();await panel.locator('input').nth(119).check();
      await rows.nth(0).locator('input[data-field="pronunciation"]').fill('sound changed');
      await rows.nth(0).locator('input[type=checkbox]').first().uncheck();
      panel=await select(119);await observeCounts();
      const sourceLast=(await legend()).includes('文字 120 '+chars[119].glyph);
      const lastInitial=await panel.locator('input').nth(2).isChecked();
      await panel.locator('input').nth(0).check();await panel.locator('input').nth(1).check();
      panel=await select(0);await observeCounts();
      const switched=await panel.locator('input').nth(0).isChecked()&&await panel.locator('input').nth(1).isChecked()&&await panel.locator('input').nth(119).isChecked()&&await rows.nth(0).locator('input[data-field="pronunciation"]').inputValue()==='sound changed';
      await rows.first().locator('button[aria-expanded]').click();
      assert.equal(await group.locator('.following-grid').count(),0);
      await rows.first().locator('input[data-field="glyph"]').fill(chars[0].glyph);
      assert.equal(await group.locator('.following-grid').count(),0);
      panel=await select(0);
      assert.equal(await rows.first().locator('input[data-field="pronunciation"]').inputValue(),'sound changed');
      const remove=rows.nth(1).getByRole('button',{name:/文字を削除$/});
      await remove.click();
      const dialog=page.locator('dialog[open]');
      assert.ok((await dialog.innerText()).includes(chars[1].glyph));
      await dialog.locator('button').first().click();
      assert.equal(await rows.count(),120);
      await remove.click();
      await dialog.locator('.dialog-confirm').click();
      await rows.nth(119).waitFor({state:'detached'});assert.equal(await rows.count(),119);
      panel=await select(0);await observeCounts();
      const cleaned=await panel.locator('input').count()===119&&await panel.locator('input').first().isChecked()&&await panel.locator('input').last().isChecked();
      await rows.nth(0).locator('.adjacent-order-actions button').last().click();
      await page.waitForFunction(g=>document.querySelector('.language-structure > fieldset:first-child .symbol-entry input[data-field="glyph"]')?.value===g,chars[2].glyph);
      const selectedAfterMove=await rows.nth(1).locator('button[aria-expanded="true"]').count()===1;
      panel=await select(1);await observeCounts();
      const afterMove=await panel.locator('input').nth(1).isChecked()&&await panel.locator('input').last().isChecked()&&await rows.nth(1).locator('input[data-field="pronunciation"]').inputValue()==='sound changed';
      const layout=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('.following-grid')].every(e=>e.scrollWidth<=e.clientWidth+1));
      const expected=structuredClone(chars);
      expected[0].pronunciation='sound changed';expected[0].canStart=false;expected[0].nextIds.push(chars[0].id,chars[119].id);expected[119].nextIds.push(chars[0].id,chars[1].id);
      expected.splice(1,1);for(const c of expected)c.nextIds=c.nextIds.filter(id=>id!==chars[1].id);
      [expected[0],expected[1]]=[expected[1],expected[0]];
      await page.locator('.studio-editor').getByRole('button',{name:'下書きを保存',exact:true}).click();
      await page.locator('main [role=status]').filter({hasText:'下書きを保存しました。'}).waitFor();
      const saved=(await request('GET','/api/admin/nodes')).find(n=>n.id===l);
      const persisted=JSON.stringify(JSON.parse(saved.draft.details.characters))===JSON.stringify(expected)&&!saved.published;
      records.push({width,counts,singlePanels,sourceFirst,sourceLast,distinctTargets,selectedAfterMove,layout,firstInitial,lastInitial,switched,cleaned,afterMove,persisted});
      await ctx.close();
    }
    const result={'出力.選択文字の後続欄限定':records.every(r=>Math.max(...r.counts)===120&&r.singlePanels.every(n=>n===1)),
      '出力.選択元と後続先の識別':records.every(r=>r.sourceFirst&&r.sourceLast&&r.distinctTargets&&r.selectedAfterMove&&r.layout),
      '出力.入力と関係の保存維持':records.every(r=>r.firstInitial&&r.lastInitial&&r.switched&&r.cleaned&&r.afterMove&&r.persisted)};
    console.log('character following evidence',JSON.stringify(records));
    console.log('character following observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
