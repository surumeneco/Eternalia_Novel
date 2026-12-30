import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { observePresetRowIdentity } from './preset-row-identity-observer.mjs';

test('A-LC05: preset edits retain row identity, focus and persisted values', {timeout:120000}, async()=>{
  const result=await observePresetRowIdentity();assert.ok(Object.values(result).every(Boolean),JSON.stringify(result));
});

/** ST-03 / AC-50 / A-LC05: cross the former 30-row threshold with
 * a real saved category revision and old/new TipSection snapshots. */
test('A-LC05: 31 preset rows survive deletion, save and future-only copying', {timeout:180000}, async()=>{
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  assert.notEqual(process.env.NODE_ENV,'production');
  const base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const browser=await chromium.launch({headless:true});
  try{
    for(const width of [1280,320]){
      const context=await browser.newContext({viewport:{width,height:844},locale:'ja-JP',reducedMotion:'reduce'});
      try{
        await context.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
        const request=async(method,path,data)=>{
          const response=await context.request.fetch(base+path,{method,headers:{Origin:base},data});
          assert.ok(response.ok(),method+' '+path+' '+await response.text());
          return response.json();
        };
        const create=async(kind,parentId,title,details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title,body:'',details}})).id;
        const nodes=()=>request('GET','/api/admin/nodes');
        const publish=async id=>request('POST','/api/admin/nodes/'+id+'/publish',{expectedRevision:(await nodes()).find(n=>n.id===id).revision});
        const sections=async id=>(await nodes()).filter(n=>n.kind==='tipSection'&&n.parentId===id).sort((a,b)=>a.order-b.order).map(n=>({
          id:n.id,order:n.order,revision:n.revision,draft:n.draft,published:n.published,isPublic:n.isPublic,publicSince:n.publicSince,
        }));
        const values=entries=>entries.map(n=>({title:n.draft.title,body:n.draft.body}));
        const prefix='preset-capacity-'+randomUUID();
        const original=Array.from({length:30},(_,i)=>({title:'項目 '+(i+1),body:'本文 '+(i+1)}));
        const series=await create('series',null,prefix);
        const category=await create('category',series,prefix+'-category',{presets:JSON.stringify(original)});
        const existing=await create('tip',category,prefix+'-existing');
        const initial=await sections(existing);assert.deepEqual(values(initial),original);
        for(const id of [series,category,existing,initial[0].id])await publish(id);
        const oldSnapshot=await sections(existing);
        assert.ok(oldSnapshot[0].published,'published section fixture required');
        const page=await context.newPage();
        await page.goto(base+'/admin/series/'+series+'/settings/categories/'+category+'/edit');
        await page.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
        const editor=page.locator('.presets-editor'),rows=editor.locator('.preset-item');
        const add=editor.getByRole('button',{name:'設定項目のプリセット - 末尾に追加',exact:true});
        await rows.nth(29).waitFor();assert.equal(await rows.count(),30);
        const fields=()=>rows.evaluateAll(es=>es.map(e=>({title:e.querySelector('input').value,body:e.querySelector('textarea').value})));
        assert.deepEqual(await fields(),original);
        assert.ok(await add.isEnabled());
        await rows.nth(14).locator('.preset-actions button').last().click();
        await page.locator('dialog[open] .dialog-confirm').click();
        await rows.nth(29).waitFor({state:'detached'});
        assert.equal(await rows.count(),29);assert.equal(await add.isEnabled(),true);
        const retained=original.filter((_,i)=>i!==14);
        assert.deepEqual(await fields(),retained);
        await editor.getByRole('button',{name:'設定項目のプリセット - 末尾に追加',exact:true}).click();
        await rows.nth(29).waitFor();
        assert.ok(await rows.last().locator('input').evaluate(input=>{
          const rect=input.getBoundingClientRect();
          return document.activeElement===input && rect.top>=0 && rect.bottom<=innerHeight;
        }));
        assert.ok(await add.isEnabled());
        const replacement={title:'追加した項目',body:'追加した本文'};
        await rows.last().locator('input').fill(replacement.title);
        await rows.last().locator('textarea').fill(replacement.body);
        await add.click();await rows.nth(30).waitFor();
        const extra={title:'次の項目',body:'次の本文'};
        await rows.last().locator('input').fill(extra.title);
        await rows.last().locator('textarea').fill(extra.body);
        const expected=[...retained,replacement,extra];assert.deepEqual(await fields(),expected);
        const saved=page.waitForResponse(r=>r.request().method()==='PATCH'&&new URL(r.url()).pathname==='/api/admin/nodes/'+category);
        await page.locator('.studio-editor').getByRole('button',{name:'下書きを保存',exact:true}).click();
        const response=await saved;assert.ok(response.ok(),await response.text());
        await page.locator('main [role=status]').filter({hasText:'下書きを保存しました。'}).waitFor();
        const after=(await nodes()).find(n=>n.id===category);
        assert.deepEqual(JSON.parse(after.draft.details.presets),expected);
        assert.deepEqual(await sections(existing),oldSnapshot,'existing section identities, drafts and published snapshots remain unchanged');
        const future=await create('tip',category,prefix+'-future');
        const copied=await sections(future);assert.deepEqual(values(copied),expected);
        assert.equal(new Set(copied.map(n=>n.id)).size,31);
        assert.ok(copied.every(n=>!n.isPublic&&n.published===null&&!oldSnapshot.some(o=>o.id===n.id)));
        console.log('preset capacity evidence',JSON.stringify({width,initial:30,removed:29,restored:30,saved:31,existingUnchanged:30,futureCopied:31}));
      }finally{await context.close();}
    }
  }finally{await browser.close();}
});
