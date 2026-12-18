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
   const reader=await browser.newContext();const anon=await reader.newPage();const areas=['stories','settings','dictionaries','timeline'];let manage=true,hidden=true;
   for(const area of areas){await open('/series/'+f.seriesA+'/'+area);await page.locator('main h1').waitFor();const control=page.locator('main .author-edit-link');await control.waitFor({timeout:1500}).catch(()=>{});manage=manage&&await control.count()===1&&(await control.getAttribute('href'))===root+'/'+area;
    await open('/series/'+f.seriesA+'/'+area,anon);hidden=hidden&&await anon.locator('main .author-edit-link').count()===0;}
   await open('/series/'+f.seriesA);const control=page.locator('main .author-edit-link');await control.waitFor();const series=(await control.getAttribute('href'))===root+'/edit';await open('/series/'+f.seriesA+'/settings/'+f.category+'/'+f.tip);await control.waitFor();const tip=(await control.getAttribute('href'))===root+'/settings/tips/'+f.tip+'/edit';
   return result({'領域管理一致':manage,'個別編集維持':series&&tip,'匿名非表示':hidden});
  }finally{await browser.close()}}
 };
}
