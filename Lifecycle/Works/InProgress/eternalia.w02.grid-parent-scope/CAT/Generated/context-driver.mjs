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
   const open=async(path,p=page)=>{const r=await p.goto(base+path);assert.equal(r?.status(),200);await p.waitForFunction(()=>Boolean(document.querySelector('#__nuxt')?.__vue_app__));await p.locator('.admin-node-grid tbody tr').first().waitFor()};
   const result=values=>{console.log('Actual observed output',JSON.stringify(values));return Object.fromEntries(Object.entries(values).map(([k,v])=>['出力.'+k,v]))};
   const volume2=await create('volume',f.seriesA,f.prefix+'-other-volume');const part2=await create('part',volume2,f.prefix+'-other-part');const chapter2=await create('chapter',part2,f.prefix+'-other-chapter');
   const language2=await create('language',f.seriesA,f.prefix+'-other-language');const word2=await create('word',language2,f.prefix+'-other-word',{meanings:'[]'});
   const foreignVolume=await create('volume',f.seriesB,f.prefix+'-foreign-volume');const foreignPart=await create('part',foreignVolume,f.prefix+'-foreign-part');await create('chapter',foreignPart,f.prefix+'-foreign-chapter');
   await open(root+'/stories/chapters');await page.locator('.admin-node-grid tbody tr').first().waitFor();
   const add=page.locator('.grid-create a[href*="/create/"]'),v=page.locator('[data-parent-filter="volume"]'),p=page.locator('[data-parent-filter="part"]');
   const unselected=await add.count()===0;const initialText=await page.locator('.admin-node-grid tbody').innerText();let top=false,direct=false,match=false;
   if(await v.count()&&await p.count()){await v.selectOption(volume2);top=!(await page.locator('.admin-node-grid tbody').innerText()).includes(f.prefix+'-unpublished-draft-title');await p.selectOption(part2);const rows=await page.locator('.admin-node-grid tbody tr').all();direct=rows.length===1&&(await rows[0].innerText()).includes(f.prefix+'-other-chapter');match=await add.count()===1&&(await add.getAttribute('href'))?.endsWith('/create/chapter/'+part2)}
   await open(root+'/dictionaries/words');await page.locator('.admin-node-grid tbody tr').first().waitFor();const lang=page.locator('[data-parent-filter="language"]');let wordMatch=false;if(await lang.count()){await lang.selectOption(language2);const target=root+'/create/word/'+language2;await page.locator('.grid-create a[href="'+target+'"]').waitFor();await page.locator('.admin-node-grid tbody a[href$="/'+word2+'/edit"]').waitFor();wordMatch=await add.count()===1&&(await add.getAttribute('href'))===target&&await page.locator('.admin-node-grid tbody tr').count()===1&&await page.locator('.admin-node-grid tbody a[href$="/'+f.word+'/edit"]').count()===0}
   return result({'未選択追加なし':unselected,'上位絞込':top,'直接親絞込':direct,'追加先一致':match,'他系列除外':!initialText.includes(f.prefix+'-foreign-chapter'),'単語追加先一致':wordMatch});
  }finally{await browser.close()}}
 };
}
