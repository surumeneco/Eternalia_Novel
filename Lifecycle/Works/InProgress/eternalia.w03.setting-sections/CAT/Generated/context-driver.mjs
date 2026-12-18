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
   const original=await get(f.section);const second=await create('tipSection',f.tip,original.draft.title,{},'second public body');await action(second,'publish');
   const secret=f.prefix+'-secret-section';await create('tipSection',f.tip,secret,{},'private body');
   const reader=await browser.newContext();const p=await reader.newPage();
   await open('/series/'+f.seriesA+'/settings/'+f.category+'/'+f.tip,p);
   await p.getByRole('heading',{name:f.prefix+'-visible-setting',exact:true}).waitFor();
   const details=p.locator('details.setting-section');const toc=p.locator('.setting-section-toc a');
   const ids=await details.evaluateAll(es=>es.map(e=>e.id));const links=await toc.evaluateAll(es=>es.map(e=>e.getAttribute('href')));
   const expected=[f.section,second].map(id=>'setting-section-'+id);const ordered=JSON.stringify(ids)===JSON.stringify(expected)&&JSON.stringify(links)===JSON.stringify(expected.map(id=>'#'+id));
   const allOpen=await details.count()===2&&await details.evaluateAll(es=>es.every(e=>e.open));let independent=false,reopened=false;
   if(await details.count()===2&&await toc.count()===2){await details.nth(1).locator('summary').click();independent=await details.first().evaluate(e=>e.open)&&!await details.nth(1).evaluate(e=>e.open);await toc.nth(1).click();reopened=await details.nth(1).evaluate(e=>e.open)&&new URL(p.url()).hash==='#'+expected[1]}
   return result({'公開目次':ordered,'初期全開':allOpen,'個別開閉':independent,'目次再展開':reopened,'非公開秘匿':!(await p.locator('main').innerText()).includes(secret)});
  }finally{await browser.close()}}
 };
}
