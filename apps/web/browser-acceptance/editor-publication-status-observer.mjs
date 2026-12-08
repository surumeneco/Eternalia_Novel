/** A-PB07: compare the actual individual editor with the publication grid and anonymous API. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observeEditorPublicationStatus() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB, '1');
  const base=process.env.HTTP_BASE_URL;
  assert.match(base??'', /^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out=Object.fromEntries(['公開版設定分離','自身非公開','予約期限再評価','公開版祖先判定','権威時刻欠落','表示操作無変更'].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP'}), anonymous=await browser.newContext();
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    await ctx.addInitScript(()=>{const now=Date.now.bind(Date);Date.now=()=>now()+86400000*3;});
    const prefix='editor-status-'+randomUUID();
    const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const nodes=()=>request('GET','/api/admin/nodes');
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,title)=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+title,body:title,details:{}}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const s=await make('series',null,'series'), a=await make('category',s,'A'), b=await make('category',s,'B');
    const tip=await make('tip',a,'tip'), pending=await make('tip',a,'pending'), priv=await make('tip',a,'private'), unpub=await make('tip',a,'unpublished');
    for(const id of [s,a,b,tip,pending,priv])await mutate(id,'publish');
    await mutate(b,'visibility',{isPublic:false,publicSince:null});
    await mutate(priv,'visibility',{isPublic:false,publicSince:null});
    await mutate(tip,'move-category',{targetCategoryId:b});
    const page=await ctx.newPage(), grid=await ctx.newPage();
    const root='/admin/series/'+s;
    const open=async id=>{const r=await page.goto(base+root+'/settings/tips/'+id+'/edit');assert.equal(r?.status(),200);await page.locator('.publication-editor').waitFor();};
    const state=page.locator('.publication-editor .publication-effective-status');
    await open(unpub);
    if(await state.count()!==1){console.log('editor status observed',JSON.stringify(out));return out;}
    const editor=page.locator('.publication-editor');
    const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
    const before=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.公開版設定分離']=(await state.innerText()).includes('公開版なし')&&(await editor.innerText()).includes('自身：非公開')&&(await editor.innerText()).includes('公開版：なし');
    await open(priv);
    out['出力.自身非公開']=(await state.innerText()).includes('自身が非公開')&&(await editor.innerText()).includes('公開版：あり')&&(await anonymous.request.get(base+'/api/public/items/'+priv)).status()===404;
    await open(tip);
    out['出力.公開版祖先判定']=(await state.innerText()).includes('閲覧可能')&&(await anonymous.request.get(base+'/api/public/items/'+tip)).status()===200;
    await mutate(a,'visibility',{isPublic:false,publicSince:null});
    await open(tip);
    const blocked=await state.innerText();
    out['出力.公開版祖先判定']&&=blocked.includes('親による非公開')&&blocked.includes(prefix+'-A')&&!blocked.includes(prefix+'-B')&&(await anonymous.request.get(base+'/api/public/items/'+tip)).status()===404;
    await mutate(a,'visibility',{isPublic:true,publicSince:Date.now()-5000});
    const deadline=Date.now()+14000;
    await mutate(pending,'visibility',{isPublic:true,publicSince:deadline});
    await Promise.all([open(pending),grid.goto(base+root+'/publication')]);
    const row=grid.locator('.publication-row').filter({has:grid.locator('input[type=checkbox][value="'+pending+'"]')}).locator('.publication-effective-status');
    await row.waitFor();
    assert.ok(Date.now()<deadline,'deadline passed before observation');
    const initial=await state.innerText();
    const original=await get(pending);
    const early=(await anonymous.request.get(base+'/api/public/items/'+pending)).status();
    const same=await row.innerText()===initial;
    await page.waitForFunction(()=>document.querySelector('.publication-editor .publication-effective-status')?.textContent.includes('閲覧可能'),null,{timeout:18000}).catch(()=>{});
    await grid.waitForFunction(id=>Array.from(document.querySelectorAll('.publication-row')).some(r=>r.querySelector('input[type=checkbox]')?.value===id&&r.querySelector('.publication-effective-status')?.textContent.includes('閲覧可能')),pending,{timeout:4000}).catch(()=>{});
    out['出力.予約期限再評価']=initial.includes('公開待ち')&&same&&early===404&&(await state.innerText()).includes('閲覧可能')&&(await row.innerText()).includes('閲覧可能')&&(await anonymous.request.get(base+'/api/public/items/'+pending)).status()===200;
    await page.route(/\/api\/admin\/editor-context(?:\?|$)/,async route=>{const response=await route.fetch();const headers=response.headers();delete headers['x-eternalia-server-time'];await route.fulfill({response,headers});});
    await open(pending);
    out['出力.権威時刻欠落']=(await state.innerText()).includes('実効公開状態未取得');
    await page.unroute(/\/api\/admin\/editor-context(?:\?|$)/);
    const after=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.表示操作無変更']=[tip,priv,unpub].every(id=>eq(before.get(id),after.get(id)))&&eq(original,after.get(pending));
    console.log('editor status observed',JSON.stringify(out));return out;
  }finally{await browser.close();}
}
