import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
export function createDriver(){
 let browser,ctx,page,base,f;
 return {
  async prepare(){
   assert.equal(process.env.HTTP_ACCEPTANCE_DISPOSABLE_DB,'1');assert.notEqual(process.env.NODE_ENV,'production');
   base=process.env.HTTP_BASE_URL;assert.match(base??'',/^http:\/\/127\.0\.0\.1:\d+$/);
   f=JSON.parse(await readFile(process.env.HTTP_FIXTURE_FILE,'utf8'));assert.ok(f.seriesA&&f.authorToken);
   browser=await chromium.launch({headless:true});ctx=await browser.newContext({viewport:{width:1280,height:900}});
   await ctx.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);page=await ctx.newPage();
  },
  async observeState(){return {};},
  async trigger(name){try{
   assert.equal(name,'文脈表示');const root='/admin/series/'+f.seriesA;
   const headers={Origin:base};
   const req=async(method,path,data)=>{const r=await ctx.request.fetch(base+path,{method,headers,data});assert.ok(r.ok(),method+' '+path+': '+await r.text());return r.json()};
   const nodes=()=>req('GET','/api/admin/nodes');
   const get=async id=>{const node=(await nodes()).find(n=>n.id===id);assert.ok(node);return node};
   const action=async(id,endpoint,body={})=>req('POST','/api/admin/nodes/'+id+'/'+endpoint,{expectedRevision:(await get(id)).revision,...body});
   const create=async(kind,parentId,title,details={},body='')=>(await req('POST','/api/admin/nodes',{kind,parentId,content:{title,body,details}})).id;
   const row=(id,p=page)=>p.locator('.publication-row').filter({has:p.locator('input[type=checkbox][value="'+id+'"]')});
   const check=id=>row(id).locator('input[type=checkbox]');
   const open=async(path,p=page)=>{const r=await p.goto(base+path);assert.equal(r?.status(),200)};
   const result=values=>{console.log('Actual observed output',JSON.stringify(values));return Object.fromEntries(Object.entries(values).map(([k,v])=>['出力.'+k,v]))};
   const deadline=Date.now()+12000;
   await action(f.scheduled,'visibility',{isPublic:true,publicSince:deadline});
   await action(f.hiddenTip,'visibility',{isPublic:true,publicSince:deadline+86400000});
   const skew=await browser.newContext();await skew.addCookies([{name:'eternalia_author',value:f.authorToken,url:base,httpOnly:true,sameSite:'Lax'}]);
   await skew.addInitScript(()=>{const original=Date.now.bind(Date);Date.now=()=>original()+3*86400000});const other=await skew.newPage();
   await Promise.all([open(root+'/publication'),open(root+'/publication',other)]);
   await Promise.all([row(f.scheduled).waitFor(),row(f.scheduled,other).waitFor()]);
   const status=(id,p=page)=>row(id,p).locator('.publication-effective-status').first().innerText();
   const before=await status(f.scheduled), skewBefore=await status(f.scheduled,other), parent=await status(f.hiddenTip);
   assert.ok(Date.now()<deadline,'fixture deadline passed before observation');
   assert.equal((await ctx.request.get(base+'/api/public/items/'+f.scheduled)).status(),404);
   await page.getByLabel('公開状態').selectOption('visible');
   assert.ok(await row(f.scheduled).count()===0 || !before.includes('公開待ち'));
   await new Promise(r=>setTimeout(r,Math.max(0,deadline-Date.now()+500)));
   assert.equal((await ctx.request.get(base+'/api/public/items/'+f.scheduled)).status(),200);
   const appeared=await row(f.scheduled).waitFor({timeout:3500}).then(()=>true,()=>false);
   const after=await status(f.scheduled,other);
   return result({'権威時刻':before.includes('公開待ち')&&skewBefore.includes('公開待ち'),'期限再評価':after.includes('閲覧可能')&&appeared,'祖先優先':parent.includes('親による非公開')&&parent.includes(f.prefix+'-private-category'),'絞込追従':appeared&&(!appeared|| (await status(f.scheduled)).includes('閲覧可能'))});
  }finally{await browser.close()}}
 };
}
