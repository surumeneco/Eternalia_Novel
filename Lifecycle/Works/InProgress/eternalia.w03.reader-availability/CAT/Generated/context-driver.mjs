import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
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
   const reader=await browser.newContext();const p=await reader.newPage();
   const unavailable='存在しないか、現在公開されていない可能性があります。';
   const failure='公開シリーズを取得できませんでした。';
   await open('/series',p);await p.getByRole('link',{name:f.prefix+'-world-A',exact:true}).waitFor();
   await p.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
   const resume=async()=>{await p.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));};
   const listUrl=base+'/api/public/series';
   await p.route(listUrl,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"private failure details"}'}));await resume();
   const explained=await p.getByText(failure,{exact:true}).waitFor({timeout:2000}).then(()=>true,()=>false);
   let retry=false;if(explained){await p.unroute(listUrl);await p.getByRole('button',{name:'再試行',exact:true}).click();retry=await p.getByRole('link',{name:f.prefix+'-world-A',exact:true}).waitFor({timeout:4000}).then(()=>true,()=>false)}else await p.unroute(listUrl);
   await p.route(listUrl,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));await resume();
   const empty=await p.getByText('現在、公開中のシリーズはありません。',{exact:true}).waitFor({timeout:2000}).then(()=>true,()=>false);await p.unroute(listUrl);
   const detail='/series/'+f.seriesA+'/settings/'+f.category+'/'+f.tip;
   await open(detail,p);await p.getByRole('heading',{name:f.prefix+'-visible-setting',exact:true}).waitFor();
   await p.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));
   const itemUrl=base+'/api/public/series/'+f.seriesA+'/screen/detail/'+f.tip;await p.route(itemUrl,r=>r.fulfill({status:503,contentType:'application/json',body:'{"message":"private failure details"}'}));await resume();
   const network=await p.getByRole('heading',{name:'読み込めませんでした',exact:true}).waitFor({timeout:2000}).then(()=>true,()=>false);
   const masked=!(await p.locator('main').innerText()).includes(f.prefix+'-visible-setting')&&!(await p.locator('main').innerText()).includes('private failure details');await p.unroute(itemUrl);
   await open('/series/'+f.seriesA+'/settings/'+f.hiddenCategory+'/'+f.hiddenTip,p);await p.getByText(unavailable,{exact:true}).waitFor();const hidden=(await p.getByRole('alert').innerText()).trim();const secrecy=!(await p.locator('main').innerText()).includes(f.prefix+'-private-');
   await open('/series/'+f.seriesA+'/settings/'+randomUUID()+'/'+randomUUID(),p);await p.getByText(unavailable,{exact:true}).waitFor();const missing=(await p.getByRole('alert').innerText()).trim();
   return result({'一覧失敗説明':explained,'一覧空状態':empty,'一覧再試行':retry,'詳細通信区別':network,'非公開不存在同一':hidden===missing,'非公開秘匿':secrecy&&masked});
  }finally{await browser.close()}}
 };
}
