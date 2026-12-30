import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

export async function observeSelectedScheduleSave() {
  assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');
  const base=process.env.HTTP_BASE_URL; assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
  const fixture=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));
  const out=Object.fromEntries(["一括入口","対象確認","取消保持","個別日時保存","対象外不変","適用不可明示","部分失敗","読戻し不明"].map(k=>['出力.'+k,false]));
  const browser=await chromium.launch({headless:true});
  try {
    const ctx=await browser.newContext({locale:'ja-JP',viewport:{width:390,height:844}});
    await ctx.addCookies([{name:'eternalia_author',value:fixture.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
    const prefix='batch-date-'+randomUUID();
    const request=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers:{Origin:base},data});assert.ok(r.ok(),method+' '+path+' '+await r.text());return r.json();};
    const nodes=()=>request('GET','/api/admin/nodes');
    const get=async id=>(await nodes()).find(n=>n.id===id);
    const make=async(kind,parentId,title)=>(await request('POST','/api/admin/nodes',{kind,parentId,content:{title:prefix+'-'+title,body:title,details:{}}})).id;
    const mutate=async(id,op,fields={})=>request('POST','/api/admin/nodes/'+id+'/'+op,{expectedRevision:(await get(id)).revision,...fields});
    const s=await make('series',null,'series'), cat=await make('category',s,'category');
    const a=await make('tip',cat,'a'), b=await make('tip',cat,'b'), c=await make('tip',cat,'c'), other=await make('tip',cat,'other'), never=await make('tip',cat,'never');
    for(const id of [s,cat,a,b,c,other]) await mutate(id,'publish');
    const old=Date.parse('2099-02-03T00:15:00Z');
    for(const id of [a,b,c])await mutate(id,'visibility',{isPublic:id!==b,publicSince:old});
    for(const id of [a,b,c]){const n=await get(id);await request('PATCH','/api/admin/nodes/'+id,{expectedRevision:n.revision,content:{...n.draft,body:'new saved draft'}});}
    const before=new Map((await nodes()).map(n=>[n.id,n]));
    const page=await ctx.newPage();await page.goto(base+'/admin/series/'+s+'/publication');
    const row=id=>page.locator('.publication-row').filter({has:page.locator('input[type=checkbox][value="'+id+'"]')});
    const check=id=>row(id).locator('input[type=checkbox]');
    const date=id=>row(id).locator('input[type=datetime-local]');
    const batch=page.getByRole('button',{name:'選択行の日時を保存',exact:true});
    const dialog=page.locator('dialog.eternalia-dialog[open]');
    const details=()=>dialog.locator('.dialog-targets li').allInnerTexts();
    const close=async()=>{await dialog.locator('button').first().click();await dialog.waitFor({state:'hidden'});};
    const accept=async()=>{await dialog.locator('button.dialog-confirm').click();await dialog.waitFor({state:'hidden'});};
    const mutations=[];page.on('request',r=>{if(r.method()==='POST'&&/\/api\/admin\/nodes\/[^/]+\/visibility$/.test(new URL(r.url()).pathname))mutations.push({id:new URL(r.url()).pathname.split('/').at(-2),body:r.postDataJSON()});});
    await row(a).waitFor();
    assert.equal(await page.locator('.batch-toolbar button').count(),0,'do not expose batch actions before selection');
    const rowName=await row(a).getByRole('rowheader').innerText();
    await check(a).check();
    assert.equal(await batch.isDisabled(),true,'unchanged dates cannot be saved');
    assert.equal(await row(a).getByRole('rowheader').innerText(),rowName);
    assert.equal(await row(a).locator('.publication-date details').evaluate(d=>d.open),false);
    await row(a).locator('.publication-date summary').click();
    const typedDate=row(a).locator('.publication-date input[type=text]');
    const saveOne=row(a).getByRole('button',{name:'日時を保存',exact:true});
    assert.equal(await typedDate.inputValue(),'2099-02-03 09:15:00');
    await typedDate.fill('2099-02-03 09:15:01');
    assert.ok(await saveOne.isEnabled() && await batch.isEnabled());
    await typedDate.fill('2099-02-03 09:15:00');
    await typedDate.blur();
    assert.ok(await saveOne.isDisabled() && await batch.isDisabled(),'restoring the displayed zero seconds must undo the edit');
    out['出力.一括入口']=await batch.count()===1 && await row(a).getByRole('button',{name:'日時を保存',exact:true}).count()===1;
    if(!await batch.count()){console.log('SCHEDULE_OBSERVATIONS '+JSON.stringify(out));return out;}
    const aInput='2032-04-05T07:30', aTime=Date.parse(aInput+':00+09:00'), otherInput='2034-08-09T10:11';
    for(const id of [b,c,other])await row(id).locator('.publication-date summary').click();
    await date(a).fill(aInput);await date(b).fill('');await date(c).fill('');await date(other).fill(otherInput);
    for(const id of [a,b,c])await check(id).check();
    assert.match(await page.locator('.batch-toolbar').innerText(),/日時変更\s*3/);
    await batch.click();await dialog.waitFor();const descriptions=await details();
    out['出力.対象確認']=descriptions.length===3&&[a,b,c].every(id=>descriptions.some(d=>d.includes(before.get(id).draft.title)&&d.includes(prefix+'-category')&&d.includes('2099')))&&descriptions.some(d=>d.includes(prefix+'-a')&&d.includes('2032'))&&descriptions.some(d=>d.includes(prefix+'-b')&&d.includes('未設定'))&&descriptions.some(d=>d.includes(prefix+'-c')&&d.includes('現在時刻'));
    await close();out['出力.取消保持']=mutations.length===0&&(await Promise.all([a,b,c].map(id=>check(id).isChecked()))).every(Boolean)&&await date(a).inputValue()===aInput&&await date(b).inputValue()===''&&await date(c).inputValue()===''&&await date(other).inputValue()===otherInput&&JSON.stringify(await get(a))===JSON.stringify(before.get(a));
    await batch.click();await dialog.waitFor();const start=Date.now();await accept();
    for(const id of [a,b,c])await row(id).locator('[data-batch-result="success"]').waitFor();
    const after=new Map((await nodes()).map(n=>[n.id,n]));
    out['出力.個別日時保存']=mutations.length===3&&mutations.every(m=>m.body.expectedRevision===before.get(m.id).revision&&m.body.isPublic===before.get(m.id).isPublic)&&mutations.find(m=>m.id===a)?.body.publicSince===aTime&&mutations.find(m=>m.id===b)?.body.publicSince===null&&mutations.find(m=>m.id===c)?.body.publicSince===null&&after.get(a).publicSince===aTime&&after.get(b).publicSince===null&&after.get(c).publicSince>=start-1000&&after.get(c).publicSince<=Date.now()+1000&&[a,b,c].every(id=>after.get(id).isPublic===before.get(id).isPublic&&JSON.stringify(after.get(id).published)===JSON.stringify(before.get(id).published)&&JSON.stringify(after.get(id).draft)===JSON.stringify(before.get(id).draft));
    out['出力.対象外不変']=await date(other).inputValue()===otherInput&&JSON.stringify(after.get(other))===JSON.stringify(before.get(other))&&(await Promise.all([a,b,c].map(id=>check(id).isChecked()))).every(x=>!x);
    // A clean row and an unpublished row may not be silently excluded.
    await check(a).check();await check(never).check();
    assert.equal(await batch.isDisabled(),true);
    const problems=page.locator('.batch-date-problems');
    await problems.locator('summary').click();
    const invalid=await problems.locator('li').allInnerTexts();
    out['出力.適用不可明示']=mutations.length===3&&invalid.some(d=>d.includes(prefix+'-a')&&d.includes('変更'))&&invalid.some(d=>d.includes(prefix+'-never')&&d.includes('公開版'))&&await check(a).isChecked()&&await check(never).isChecked();
    await check(a).uncheck();await check(never).uncheck();
    // Real revision conflict occurs after loading the selected rows.
    await date(a).fill('2035-01-01T01:01');await date(b).fill('2036-01-01T01:01');await check(a).check();await check(b).check();
    const fresh=await get(b);await request('PATCH','/api/admin/nodes/'+b,{expectedRevision:fresh.revision,content:{...fresh.draft,body:'concurrent draft'}});
    await batch.click();await dialog.waitFor();await accept();await row(a).locator('[data-batch-result="success"]').waitFor();await row(b).locator('[data-batch-result="failed"]').waitFor();
    out['出力.部分失敗']=!(await check(a).isChecked())&&await check(b).isChecked()&&await date(b).inputValue()==='2036-01-01T01:01'&&(await get(b)).publicSince===null&&await date(other).inputValue()===otherInput;
    await check(b).uncheck();
    // A real successful write followed by failed readback is not a verified success.
    await date(a).fill('2037-01-01T01:01');await check(a).check();
    const publication='**/api/admin/series/'+s+'/publication';
    await page.route(publication,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"readback unavailable"}'}));
    await batch.click();await dialog.waitFor();await accept();await row(a).locator('[data-batch-result="unknown"]').waitFor();
    const committed=(await get(a)).publicSince===Date.parse('2037-01-01T01:01:00+09:00');
    await page.unroute(publication);await page.getByRole('button',{name:'再読込',exact:true}).click();
    const ack=row(a).locator('[data-ack-unknown]');await ack.waitFor();
    out['出力.読戻し不明']=committed&&await check(a).isChecked()&&await ack.count()===1&&await date(other).inputValue()===otherInput;
    await ack.click();out['出力.読戻し不明']&&=!(await check(a).isChecked());
    console.log('SCHEDULE_OBSERVATIONS '+JSON.stringify(out));return out;
  }finally{await browser.close();}
}
