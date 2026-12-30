/** U26 / PB-18: actual individual and batch visibility changes, not snapshot-only publication. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observeVisibilityActions() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out=Object.fromEntries(['個別確認','取消保持','非公開版保持','再公開下書き反映','一括対象別確認','一括対象別結果','一括永続状態'].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='visibility-actions-'+randomUUID();
    const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const nodes=()=>request('GET','/api/admin/nodes');const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,title)=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+title,body:title,details:{}}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const edit=async(id,body)=>{const n=await get(id);await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:n.revision,content:{...n.draft,body}});};
    const s=await make('series',null,'series'), p=await make('category',s,'category'), a=await make('tip',p,'individual'), b=await make('tip',p,'private'), c=await make('tip',p,'public'), u=await make('tip',p,'no-snapshot');
    for(const id of [s,p,a,b,c])await mutate(id,'publish');
    const future=Date.parse('2099-02-03T00:15:00Z');
    await mutate(a,'visibility',{isPublic:true,publicSince:future});await mutate(b,'visibility',{isPublic:false,publicSince:future});
    for(const id of [a,b,c])await edit(id,'new saved draft '+id);
    const before=new Map((await nodes()).map(n=>[n.id,n]));
    const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    const page=await ctx.newPage(), root='/admin/series/'+s;
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const sent=[];page.on('request',r=>{if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/visibility$/.test(new URL(r.url()).pathname))sent.push({id:new URL(r.url()).pathname.split('/').at(-2),body:r.postDataJSON()});});
    await page.goto(base+root+'/settings/tips/'+a+'/edit');
    const editor=page.locator('.publication-editor');await editor.waitFor();
    const hide=editor.getByRole('button',{name:'非公開にする',exact:true});
    // Red is a real click on the old UI: it submits without a confirmation. No selector timeout is treated as an expected assertion failure.
    const outcome=Promise.race([dialog.waitFor().then(()=> 'dialog'),page.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith('/'+a+'/visibility')).then(()=> 'request')]);
    await hide.click();if(await outcome==='request'){console.log('visibility action observed',JSON.stringify(out));return out;}
    const info=await dialog.innerText();
    out['出力.個別確認']=info.includes(before.get(a).draft.title)&&info.includes(before.get(p).draft.title)&&info.includes('2099')&&info.includes('公開版')&&info.includes('保持')&&info.includes('子孫')&&(await dialog.locator('button.dialog-confirm').innerText())==='非公開にする';
    await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
    out['出力.取消保持']=sent.length===0&&eq(await get(a),before.get(a));
    await hide.click();await dialog.locator('button.dialog-confirm').click();await page.getByText('非公開にしました。',{exact:true}).waitFor();
    const hidden=await get(a);
    out['出力.非公開版保持']=!hidden.isPublic&&hidden.publicSince===future&&eq(hidden.published,before.get(a).published)&&eq(hidden.draft,before.get(a).draft);
    await page.goto(base+root+'/publication');
    const row=id=>page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+id+'"]')});
    const check=id=>row(id).locator('input[type=checkbox]');
    await row(a).waitFor();
    const show=row(a).getByRole('button',{name:'公開に戻す',exact:true});
    await show.click();await dialog.waitFor();const showInfo=await dialog.innerText();
    out['出力.個別確認']&&=showInfo.includes(before.get(a).draft.title)&&showInfo.includes(before.get(p).draft.title)&&showInfo.includes('2099')&&showInfo.includes('保存済みの下書き')&&showInfo.includes('祖先の公開条件')&&(await dialog.locator('button.dialog-confirm').innerText())==='公開に戻す';
    await dialog.locator('button.dialog-confirm').click();await page.getByText('公開を予約しました。',{exact:true}).waitFor();
    const republished=await get(a);
    out['出力.再公開下書き反映']=republished.isPublic&&republished.publicSince===future&&eq(republished.published.value,republished.draft);
    for(const id of [b,c,u])await check(id).check();
    const batch=page.locator('.batch-toolbar').getByRole('button',{name:'選択項目の公開設定を公開にする',exact:true});
    await row(a).locator('.publication-date summary').click();
    const dirty='2031-04-05T07:30';const date=row(a).locator('input[type=datetime-local]');await date.fill(dirty);
    await batch.click();await dialog.waitFor();const entries=await dialog.locator('.dialog-targets li').allInnerTexts();
    out['出力.一括対象別確認']=entries.length===3&&entries.some(x=>x.includes(before.get(b).draft.title)&&x.includes('保存済みの下書き')&&x.includes('2099'))&&entries.some(x=>x.includes(before.get(c).draft.title)&&x.includes('公開版は更新しません'))&&entries.some(x=>x.includes(before.get(u).draft.title)&&x.includes('公開版がない'))&&(await dialog.locator('button.dialog-confirm').innerText()).includes('公開設定を公開にする');
    await dialog.getByRole('button',{name:'キャンセル',exact:true}).click();await dialog.waitFor({state:'hidden'});
    out['出力.取消保持']&&=sent.length===2&&(await Promise.all([b,c,u].map(id=>check(id).isChecked()))).every(Boolean)&&await date.inputValue()===dirty&&eq(await get(b),before.get(b));
    await batch.click();await dialog.locator('button.dialog-confirm').click();
    for(const id of [b,c])await row(id).locator('[data-batch-result="success"]').waitFor();await row(u).locator('[data-batch-result="failed"]').waitFor();
    out['出力.一括対象別結果']=(await row(b).locator('[data-batch-result="success"]').innerText())==='公開を予約しました。'&&(await row(c).locator('[data-batch-result="success"]').innerText())==='公開設定を維持しました。'&&(await row(u).locator('[data-batch-result="failed"]').innerText()).includes('変更失敗')&&await check(u).isChecked()&&!(await check(b).isChecked())&&!(await check(c).isChecked());
    const afterB=await get(b),afterC=await get(c);
    out['出力.一括永続状態']=sent.length===4&&afterB.isPublic&&afterB.publicSince===future&&eq(afterB.published.value,afterB.draft)&&eq(afterC.published,before.get(c).published)&&eq(await get(u),before.get(u))&&eq(await get(a),republished)&&await date.inputValue()===dirty;
    console.log('visibility action observed',JSON.stringify(out));return out;
  } finally {await browser.close();}
}
