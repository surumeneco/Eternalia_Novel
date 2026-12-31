/** U26 / A-PB07: actual mixed snapshot operation, not a mock UI or a source-string assertion. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observeBatchPublicationLanguage() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out=Object.fromEntries(['単一操作表示','混在操作表示','対象別確認','取消無変更','対象別結果','操作契約維持'].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='batch-language-'+randomUUID();
    const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const nodes=()=>request('GET','/api/admin/nodes');
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,title,details={})=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+title,body:title,details}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const s=await make('series',null,'series'), category=await make('category',s,'category'), language=await make('language',s,'language',{characters:'[]',wordClasses:'[]'});
    const first=await make('tip',category,'first'), apply=await make('tip',category,'apply'), word=await make('word',language,'word',{meanings:'[]'}), other=await make('tip',category,'other');
    for(const id of [s,category,language,apply,word,other]) await mutate(id,'publish');
    const future=Date.parse('2099-02-03T00:15:00Z');
    await mutate(apply,'visibility',{isPublic:true,publicSince:future});
    await mutate(word,'visibility',{isPublic:false,publicSince:null});
    for(const id of [apply,word]){
      const n=await get(id);
      const content=id===word?{...n.draft,title:n.draft.title+'-revised'}:{...n.draft,body:'new saved draft'};
      await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:n.revision,content});
    }
    const before=new Map((await nodes()).map(n=>[n.id,n]));
    for(const id of [apply,word])assert.notDeepEqual(before.get(id).draft,before.get(id).published.value);
    const page=await ctx.newPage();await page.goto(base+'/admin/series/'+s+'/publication');
    const row=id=>page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+id+'"]')});
    const check=id=>row(id).locator('input[type=checkbox]');
    const batch=page.locator('.batch-toolbar button').first();
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const targets=[[first,'公開する','公開しました。'],[apply,'公開に反映する','公開予定の原稿を更新しました。'],[word,'非公開のまま原稿を反映','非公開のまま反映しました。']];
    await row(first).waitFor();
    const single=[];
    for(const [id,label] of targets){await check(id).check();single.push((await batch.innerText())===(id===word?label:'原稿を公開'));await check(id).uncheck();}
    out['出力.単一操作表示']=single.every(Boolean);
    for(const [id] of targets)await check(id).check();
    await row(other).locator('.publication-date summary').click();
    const dirty='2032-04-05T07:30';const otherDate=row(other).locator('input[type=datetime-local]');await otherDate.fill(dirty);
    out['出力.混在操作表示']=(await batch.innerText()).includes('原稿を公開（非公開の単語は原稿のみ反映）');
    const mutations=[];page.on('request',r=>{if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/publish$/.test(new URL(r.url()).pathname))mutations.push(new URL(r.url()).pathname.split('/').at(-2));});
    await batch.click();await dialog.waitFor();
    const descriptions=await dialog.locator('.dialog-targets li').allInnerTexts();
    assert.equal(await dialog.locator('.dialog-targets li:has(.bi-chevron-right)').count(),3);
    const gaps=await dialog.locator('.dialog-targets .bi-chevron-right').evaluateAll(arrows=>arrows.flatMap(e=>[getComputedStyle(e).marginInlineStart,getComputedStyle(e).marginInlineEnd]));
    assert.ok(gaps.length>=6&&gaps.every(gap=>gap==='6px'),JSON.stringify(gaps));
    out['出力.対象別確認']=descriptions.length===3&&targets.every(([id,label])=>descriptions.some(d=>d.includes(before.get(id).draft.title)&&d.includes(label)&&d.includes('公開日時')&&d.includes(id===word?prefix+'-language':prefix+'-category')))&&descriptions.some(d=>d.includes(before.get(apply).draft.title)&&d.includes('2099'))&&(await dialog.locator('button.dialog-confirm').innerText()).includes('原稿を公開（非公開の単語は原稿のみ反映）');
    await dialog.locator('button').first().click();await dialog.waitFor({state:'hidden'});
    out['出力.取消無変更']=mutations.length===0&&(await Promise.all(targets.map(([id])=>check(id).isChecked()))).every(Boolean)&&await otherDate.inputValue()===dirty&&JSON.stringify(await get(first))===JSON.stringify(before.get(first));
    await batch.click();await dialog.waitFor();await dialog.locator('button.dialog-confirm').click();
    for(const [id] of targets)await row(id).locator('[data-batch-result="success"]').waitFor();
    out['出力.対象別結果']=(await Promise.all(targets.map(async([id,,result])=>(await row(id).locator('[data-batch-result="success"]').innerText()).includes(result)))).every(Boolean)&&targets.every(([, ,result])=>result.length>0);
    const statusText=(await page.getByRole('status').allInnerTexts()).join('\n');
    out['出力.対象別結果']&&=targets.every(([, ,result])=>statusText.includes(result));
    const after=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.操作契約維持']=mutations.length===3&&targets.every(([id])=>mutations.includes(id)&&JSON.stringify(after.get(id).draft)===JSON.stringify(after.get(id).published.value))&&after.get(first).isPublic&&after.get(first).publicSince!==null&&after.get(apply).isPublic&&after.get(apply).publicSince===future&&!after.get(word).isPublic&&JSON.stringify(after.get(other))===JSON.stringify(before.get(other))&&await otherDate.inputValue()===dirty&&(await Promise.all(targets.map(([id])=>check(id).isChecked()))).every(v=>!v);
    console.log('batch publication language observed',JSON.stringify(out));return out;
  } finally {await browser.close();}
}
