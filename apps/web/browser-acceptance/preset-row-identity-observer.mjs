/** A-LC05: observe actual keyed row identity, focus and persisted preset values. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

export async function observePresetRowIdentity() {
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
      const prefix='preset-'+randomUUID(),headers={Origin:base};
      const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
      const original=[{title:'同名',body:'first'},{title:'同名',body:'second'},{title:'末尾',body:'third'}];
      const s=(await request('POST','/api/admin/nodes',{kind:'series',parentId:null,content:{title:prefix,body:'',details:{}}})).id;
      const c=(await request('POST','/api/admin/nodes',{kind:'category',parentId:s,content:{title:prefix,body:'',details:{presets:JSON.stringify(original)}}})).id;
      const page=await ctx.newPage();page.setDefaultTimeout(20000);
      const response=await page.goto(base+'/admin/series/'+s+'/settings/categories/'+c+'/edit');assert.equal(response.status(),200);
      await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
      const editor=page.locator('.presets-editor'),rows=editor.locator('.preset-item'),add=editor.locator('button').first();
      await rows.nth(2).waitFor();
      const fields=()=>rows.evaluateAll(es=>es.map(e=>({title:e.querySelector('input').value,body:e.querySelector('textarea').value})));
      const waitBodies=async bodies=>page.waitForFunction(b=>JSON.stringify([...document.querySelectorAll('.preset-item textarea')].map(e=>e.value))===JSON.stringify(b),bodies);
      await waitBodies(['first','second','third']);
      const a=await rows.nth(0).elementHandle(),b=await rows.nth(1).elementHandle(),d=await rows.nth(2).elementHandle();
      const same=(handle,index)=>handle.evaluate((e,i)=>e===document.querySelectorAll('.preset-item')[i],index);
      const rowFocused=handle=>handle.evaluate(e=>e.contains(document.activeElement)&&!document.activeElement.disabled);
      const fieldFocused=handle=>handle.evaluate(e=>e.querySelector('input')===document.activeElement);
      const activate=async button=>{await button.focus();await button.press('Enter');};
      const edit=rows.nth(1).locator('textarea');await edit.fill('second edited');await waitBodies(['first','second edited','third']);
      const edited=await same(b,1)&&await edit.evaluate(e=>document.activeElement===e);
      const toggle=rows.nth(1).locator('button[aria-expanded]');
      await toggle.click();assert.ok(await edit.isHidden());
      await toggle.click();assert.equal(await edit.inputValue(),'second edited');
      await activate(rows.nth(1).locator('.preset-actions button').first());await waitBodies(['second edited','first','third']);
      const moved=await same(b,0)&&await same(a,1)&&await same(d,2)&&await rowFocused(b);
      await activate(rows.nth(1).locator('.preset-actions button').last());
      await page.locator('dialog[open] .dialog-confirm').click();
      await waitBodies(['second edited','third']);
      const deletedMiddle=await same(b,0)&&await same(d,1)&&await fieldFocused(d);
      await activate(add);await waitBodies(['second edited','third','']);
      const added=await same(b,0)&&await same(d,1);
      await rows.nth(2).locator('input').fill('追加');await rows.nth(2).locator('textarea').fill('fourth');
      await activate(rows.nth(2).locator('.preset-actions button').last());
      await page.locator('dialog[open] .dialog-confirm').click();
      await waitBodies(['second edited','third']);
      const deletedLast=await same(b,0)&&await same(d,1)&&await fieldFocused(d);
      const expected=[{title:'同名',body:'second edited'},{title:'末尾',body:'third'}];
      const beforeSave=JSON.stringify(await fields())===JSON.stringify(expected);
      await page.locator('.studio-editor').getByRole('button',{name:'下書きを保存',exact:true}).click();
      await page.locator('main [role=status]').filter({hasText:'下書きを保存しました。'}).waitFor();
      const saved=(await request('GET','/api/admin/nodes')).find(n=>n.id===c);
      const persisted=JSON.stringify(JSON.parse(saved.draft.details.presets))===JSON.stringify(expected)&&!saved.published;
      await activate(rows.nth(1).locator('.preset-actions button').last());
      await page.locator('dialog[open] .dialog-confirm').click();
      await waitBodies(['second edited']);
      await activate(rows.nth(0).locator('.preset-actions button').last());
      await page.locator('dialog[open] .dialog-confirm').click();
      await waitBodies([]);
      const emptyFocus=await add.evaluate(e=>document.activeElement===e);
      records.push({width,edited,moved,deletedMiddle,added,deletedLast,emptyFocus,beforeSave,persisted});
      await ctx.close();
    }
    const result={'出力.編集移動時の行同一性':records.every(r=>r.edited&&r.moved&&r.added),
      '出力.削除後の連続操作フォーカス':records.every(r=>r.deletedMiddle&&r.deletedLast&&r.emptyFocus),
      '出力.入力順序と保存形式の維持':records.every(r=>r.beforeSave&&r.persisted)};
    console.log('preset row evidence',JSON.stringify(records));
    console.log('preset row observed',JSON.stringify(result));return result;
  }finally{await browser.close();}
}
