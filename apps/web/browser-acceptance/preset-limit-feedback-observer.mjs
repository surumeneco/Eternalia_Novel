import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

/** Observe real author UI across the former boundary, not a simulated component. */
export async function observePresetLimitFeedback(){
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});const records=[];
  try{
    for(const variant of [{width:320,locale:'ja',msg:'設定項目のプリセットは最大30件です。'},{width:1280,locale:'en',msg:'A category can contain up to 30 section presets.'}]){
      const ctx=await browser.newContext({viewport:{width:variant.width,height:844},locale:variant.locale==='ja'?'ja-JP':'en-US',reducedMotion:'reduce'});
      try{
        await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'},{name:'eternalia-ui-language',value:variant.locale,url:base}]);
        const {rows, fields, add, reason, editor, request, original, category} = await editorFixture(ctx, base, variant, 30);
        const limit=await add.isEnabled();
        await rows.nth(14).locator('.preset-actions button').last().click();await rows.nth(29).waitFor({state:'detached'});
        assert.equal(await rows.count(),29);
        const removed=await add.isEnabled()&&await editor.getByText(variant.msg,{exact:true}).count()===0;
        const retained=original.filter((_,i)=>i!==14);const retainedOk=JSON.stringify(await fields())===JSON.stringify(retained);
        await add.click();await rows.nth(29).waitFor();assert.equal(await rows.count(),30);
        await add.click();await rows.nth(30).waitFor();
        const restored=await rows.count()===31 && await add.isEnabled();
        const persisted=(await request('GET','/api/admin/nodes')).find(n=>n.id===category);
        const actual=await fields();
        const preserved=retainedOk&&JSON.stringify(actual)===JSON.stringify([...retained,{title:'',body:''},{title:'',body:''}])&&JSON.stringify(JSON.parse(persisted.draft.details.presets))===JSON.stringify(original);
        records.push({width:variant.width,locale:variant.locale,limit,removed,restored,preserved});
      }finally{await ctx.close();}
    }
  }finally{await browser.close();}
  console.log('preset edits',JSON.stringify(records));
  return {'出力.追加可能':records.every(r=>r.limit),'出力.削除後の解除':records.every(r=>r.removed),'出力.連続追加':records.every(r=>r.restored),'出力.既存入力保持':records.every(r=>r.preserved)};
}

async function editorFixture(ctx, base, variant, size) {
  const request=async(method,path,data)=>{
    const response=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});
    assert.ok(response.ok(),method+' '+path+' '+await response.text());return response.json();
  };
  const create=async(kind,parentId,title,details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title,body:'',details}})).id;
  const prefix='preset-limit-'+randomUUID();
  const original=Array.from({length:size},(_,i)=>({title:'項目 '+(i+1),body:'本文 '+(i+1)}));
  const series=await create('series',null,prefix);
  const category=await create('category',series,prefix+'-category',{presets:JSON.stringify(original)});
  const page=await ctx.newPage();await page.goto(base+'/admin/series/'+series+'/settings/categories/'+category+'/edit');
  await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
  await page.locator('html[lang="'+variant.locale+'"]').waitFor({state:'attached'});
  const editor=page.locator('.presets-editor'),rows=editor.locator('.preset-item'),add=editor.locator(':scope > button');
  await add.waitFor();assert.equal(await rows.count(),size);assert.equal(await add.count(),1);
  const fields=()=>rows.evaluateAll(es=>es.map(e=>({title:e.querySelector('input').value,body:e.querySelector('textarea').value})));
  assert.deepEqual(await fields(),original);
  const reason=()=>add.evaluate((b,msg)=>b.disabled&&b.nextElementSibling?.textContent?.trim()===msg&&b.nextElementSibling.getClientRects().length>0,variant.msg);
  return { rows, fields, add, reason, editor, request, original, category };
}

export async function openPresetEdit(size) {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  assert.notEqual(process.env.NODE_ENV, 'production');
  assert.ok(Number.isInteger(size) && size >= 0 && size <= 30);
  const base = process.env.HTTP_BASE_URL;
  assert.match(base ?? '', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture = JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE, 'utf8'));
  const browser = await chromium.launch({headless:true});
  try {
    const ctx = await browser.newContext({locale:'ja-JP', viewport:{width:320,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const variant = { locale:'ja', msg:'設定項目のプリセットは最大30件です。' };
    const {rows, fields, add, editor, request, original, category} = await editorFixture(ctx, base, variant, size);
    let count = await rows.count();
    return {
      count: () => count,
      async edit(operation) {
        try {
          const retained = original.slice();
          if (operation === '追加') {
            if (await add.isEnabled()) {
              await add.click();
              retained.push({title:'',body:''});
            }
          } else if (operation === '削除') {
            if (size) {
              const index = Math.floor((size - 1) / 2);
              await rows.nth(index).locator('.preset-actions button').last().click();
              retained.splice(index,1);
            } else assert.equal(await rows.count(),0);
          } else throw new Error('Unknown preset operation');
          count = await rows.count();
          assert.deepEqual(await fields(), retained);
          const persisted = (await request('GET','/api/admin/nodes')).find(n => n.id === category);
          assert.deepEqual(JSON.parse(persisted.draft.details.presets), original);
          const visible = await editor.getByText(variant.msg,{exact:true}).isVisible();
          if (visible) assert.equal(await add.evaluate((button, msg) =>
            button.nextElementSibling?.textContent?.trim() === msg, variant.msg), true);
          return { '出力.追加可':await add.isEnabled(), '出力.理由表示':visible };
        } finally { await browser.close(); }
      },
    };
  } catch (error) { await browser.close(); throw error; }
}
